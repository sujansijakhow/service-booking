import redis
from sqlalchemy import update

from app.core.cache import Cache
from app.models.service import Service

URL = "/api/v1/services"
ADMIN = "/api/v1/admin/services"


def names(response) -> list[str]:
    return [item["name"] for item in response.json()["items"]]


def test_listing_is_cached_until_an_admin_write(client, db, make_service, admin_headers):
    service = make_service(name="Original Name")
    assert names(client.get(URL)) == ["Original Name"]

    # Change the row behind the API's back, so only a stale cache can explain the old name
    db.execute(update(Service).where(Service.id == service.id).values(name="Changed Directly"))
    db.commit()
    assert names(client.get(URL)) == ["Original Name"]

    patched = client.patch(
        f"{ADMIN}/{service.id}",
        json={"is_available": False},
        headers=admin_headers,
    )
    assert patched.status_code == 200
    assert names(client.get(URL)) == ["Changed Directly"]


def test_each_query_gets_its_own_cache_entry(client, make_service):
    make_service(name="Mop", category="Cleaning")
    make_service(name="Pipe", category="Plumbing")

    assert names(client.get(URL, params={"category": "Cleaning"})) == ["Mop"]
    assert names(client.get(URL)) == ["Mop", "Pipe"]
    assert names(client.get(URL, params={"category": "Cleaning"})) == ["Mop"]


def test_creating_a_service_invalidates_the_listing(client, make_service, admin_headers):
    make_service(name="Existing")
    assert client.get(URL).json()["total"] == 1

    created = client.post(
        ADMIN,
        json={
            "name": "Brand New",
            "category": "Cleaning",
            "price": "20.00",
            "duration_minutes": 30,
        },
        headers=admin_headers,
    )

    assert created.status_code == 201
    assert client.get(URL).json()["total"] == 2


def test_deactivating_a_service_invalidates_the_listing(client, make_service, admin_headers):
    service = make_service(name="Going Away")
    assert client.get(URL).json()["total"] == 1

    client.delete(f"{ADMIN}/{service.id}", headers=admin_headers)

    assert client.get(URL).json()["total"] == 0


def test_everything_still_works_when_redis_is_down(
    client,
    make_service,
    admin_headers,
    monkeypatch,
):
    make_service(name="Survivor")
    dead_redis = redis.Redis(
        host="127.0.0.1",
        port=1,
        socket_connect_timeout=0.2,
        socket_timeout=0.2,
        decode_responses=True,
    )
    monkeypatch.setattr("app.services.catalog_service.Cache", lambda: Cache(dead_redis))

    listing = client.get(URL)
    created = client.post(
        ADMIN,
        json={
            "name": "Written While Redis Is Down",
            "category": "Cleaning",
            "price": "20.00",
            "duration_minutes": 30,
        },
        headers=admin_headers,
    )

    assert listing.status_code == 200
    assert listing.json()["total"] == 1
    assert created.status_code == 201
