import pytest

ADMIN = "/api/v1/admin/services"
PUBLIC = "/api/v1/services"

VALID_SERVICE = {
    "name": "Home Cleaning",
    "description": "Deep clean of your home",
    "category": "Cleaning",
    "price": "49.99",
    "duration_minutes": 90,
}


def error_code(response) -> str:
    return response.json()["error"]["code"]


def test_admin_can_create_service(client, admin_headers):
    response = client.post(ADMIN, json=VALID_SERVICE, headers=admin_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "Home Cleaning"
    assert body["price"] == "49.99"
    assert body["is_available"] is True
    assert body["is_active"] is True


def test_create_requires_authentication(client):
    response = client.post(ADMIN, json=VALID_SERVICE)

    assert response.status_code == 401


def test_customer_cannot_manage_services(client, customer_headers):
    response = client.post(ADMIN, json=VALID_SERVICE, headers=customer_headers)

    assert response.status_code == 403
    assert error_code(response) == "forbidden"


@pytest.mark.parametrize(
    "override",
    [
        {"price": "-1"},
        {"price": "10.999"},
        {"price": "abc"},
        {"duration_minutes": 0},
        {"duration_minutes": 5000},
        {"name": " "},
        {"category": ""},
    ],
)
def test_create_validates_input(client, admin_headers, override):
    response = client.post(
        ADMIN,
        json={**VALID_SERVICE, **override},
        headers=admin_headers,
    )

    assert response.status_code == 422
    assert error_code(response) == "validation_error"


def test_admin_can_get_service(client, admin_headers, make_service):
    service = make_service()

    response = client.get(f"{ADMIN}/{service.id}", headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["id"] == service.id


def test_get_unknown_service_returns_404(client, admin_headers):
    response = client.get(f"{ADMIN}/999", headers=admin_headers)

    assert response.status_code == 404
    assert error_code(response) == "service_not_found"


def test_oversized_id_is_rejected_instead_of_crashing(client, admin_headers):
    response = client.get(f"{ADMIN}/99999999999", headers=admin_headers)

    assert response.status_code == 422


def test_partial_update_only_changes_sent_fields(client, admin_headers, make_service):
    service = make_service(name="Original", price="50.00")

    response = client.patch(
        f"{ADMIN}/{service.id}",
        json={"price": "75.00"},
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["price"] == "75.00"
    assert response.json()["name"] == "Original"


@pytest.mark.parametrize("body", [{}, {"name": None}, {"price": None}])
def test_update_rejects_empty_body_and_explicit_nulls(
    client,
    admin_headers,
    make_service,
    body,
):
    service = make_service()

    response = client.patch(f"{ADMIN}/{service.id}", json=body, headers=admin_headers)

    assert response.status_code == 422


def test_update_unknown_service_returns_404(client, admin_headers):
    response = client.patch(f"{ADMIN}/999", json={"name": "Nope"}, headers=admin_headers)

    assert response.status_code == 404


def test_admin_can_toggle_availability(client, admin_headers, make_service):
    service = make_service()

    response = client.patch(
        f"{ADMIN}/{service.id}",
        json={"is_available": False},
        headers=admin_headers,
    )

    assert response.json()["is_available"] is False


def test_delete_is_a_soft_delete_that_can_be_reversed(client, admin_headers, make_service):
    service = make_service()

    deleted = client.delete(f"{ADMIN}/{service.id}", headers=admin_headers)
    assert deleted.status_code == 204

    assert client.get(f"{PUBLIC}/{service.id}").status_code == 404
    admin_view = client.get(f"{ADMIN}/{service.id}", headers=admin_headers)
    assert admin_view.json()["is_active"] is False

    reactivated = client.patch(
        f"{ADMIN}/{service.id}",
        json={"is_active": True},
        headers=admin_headers,
    )
    assert reactivated.status_code == 200
    assert client.get(f"{PUBLIC}/{service.id}").status_code == 200


def test_delete_is_idempotent(client, admin_headers, make_service):
    service = make_service()

    assert client.delete(f"{ADMIN}/{service.id}", headers=admin_headers).status_code == 204
    assert client.delete(f"{ADMIN}/{service.id}", headers=admin_headers).status_code == 204


def test_admin_list_can_include_inactive_services(client, admin_headers, make_service):
    make_service(name="Active One")
    make_service(name="Retired", is_active=False)

    everything = client.get(ADMIN, headers=admin_headers)
    only_inactive = client.get(ADMIN, params={"is_active": "false"}, headers=admin_headers)

    assert everything.json()["total"] == 2
    assert [item["name"] for item in only_inactive.json()["items"]] == ["Retired"]


def test_customer_cannot_use_admin_list(client, customer_headers):
    response = client.get(ADMIN, headers=customer_headers)

    assert response.status_code == 403
