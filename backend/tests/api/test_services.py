URL = "/api/v1/services"


def names(response) -> list[str]:
    return [item["name"] for item in response.json()["items"]]


def test_list_is_public_and_hides_inactive_services(client, make_service):
    make_service(name="Visible")
    make_service(name="Hidden", is_active=False)

    response = client.get(URL)

    assert response.status_code == 200
    assert names(response) == ["Visible"]


def test_unavailable_services_are_listed_but_can_be_filtered(client, make_service):
    make_service(name="Open")
    make_service(name="Closed", is_available=False)

    assert client.get(URL).json()["total"] == 2
    assert names(client.get(URL, params={"is_available": "false"})) == ["Closed"]


def test_search_matches_name_and_description_case_insensitively(client, make_service):
    make_service(name="Deep Cleaning", description="Full house")
    make_service(name="Plumbing", description="Fix a deep leak")
    make_service(name="Gardening")

    response = client.get(URL, params={"search": "DEEP"})

    assert names(response) == ["Deep Cleaning", "Plumbing"]


def test_search_treats_wildcards_literally(client, make_service):
    make_service(name="100% Satisfaction")
    make_service(name="Plumbing")

    response = client.get(URL, params={"search": "%"})

    assert names(response) == ["100% Satisfaction"]


def test_blank_search_means_no_filter(client, make_service):
    make_service(name="One")
    make_service(name="Two")

    response = client.get(URL, params={"search": "  "})

    assert response.json()["total"] == 2


def test_category_filter_is_case_insensitive(client, make_service):
    make_service(name="Mop", category="Cleaning")
    make_service(name="Pipe", category="Plumbing")

    response = client.get(URL, params={"category": "cleaning"})

    assert names(response) == ["Mop"]


def test_price_range_filter(client, make_service):
    make_service(name="Cheap", price="10.00")
    make_service(name="Mid", price="40.00")
    make_service(name="Expensive", price="200.00")

    response = client.get(URL, params={"min_price": "20", "max_price": "100"})

    assert names(response) == ["Mid"]


def test_inverted_price_range_is_rejected(client):
    response = client.get(URL, params={"min_price": "100", "max_price": "10"})

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "invalid_price_range"


def test_default_sort_is_name_ascending(client, make_service):
    make_service(name="Banana")
    make_service(name="Apple")

    assert names(client.get(URL)) == ["Apple", "Banana"]


def test_sort_by_price_descending(client, make_service):
    make_service(name="Cheap", price="10.00")
    make_service(name="Pricey", price="90.00")
    make_service(name="Middle", price="40.00")

    response = client.get(URL, params={"sort_by": "price", "order": "desc"})

    assert names(response) == ["Pricey", "Middle", "Cheap"]


def test_invalid_sort_field_is_rejected(client):
    response = client.get(URL, params={"sort_by": "password"})

    assert response.status_code == 422


def test_pagination_metadata(client, make_service):
    for number in range(1, 6):
        make_service(name=f"Service {number}")

    response = client.get(URL, params={"page": 3, "page_size": 2})

    body = response.json()
    assert names(response) == ["Service 5"]
    assert body["total"] == 5
    assert body["page"] == 3
    assert body["page_size"] == 2
    assert body["pages"] == 3


def test_page_beyond_the_end_is_empty(client, make_service):
    make_service()

    response = client.get(URL, params={"page": 9})

    assert response.status_code == 200
    assert response.json()["items"] == []


def test_page_size_is_capped(client):
    response = client.get(URL, params={"page_size": 101})

    assert response.status_code == 422


def test_categories_lists_only_active_ones(client, make_service):
    make_service(name="A", category="Plumbing")
    make_service(name="B", category="Cleaning")
    make_service(name="C", category="Cleaning")
    make_service(name="D", category="Retired", is_active=False)

    response = client.get(f"{URL}/categories")

    assert response.json() == ["Cleaning", "Plumbing"]


def test_detail_returns_service(client, make_service):
    service = make_service(name="Detail Me")

    response = client.get(f"{URL}/{service.id}")

    assert response.status_code == 200
    assert response.json()["name"] == "Detail Me"


def test_detail_of_inactive_or_unknown_service_is_404(client, make_service):
    inactive = make_service(is_active=False)

    assert client.get(f"{URL}/{inactive.id}").status_code == 404
    assert client.get(f"{URL}/999").status_code == 404
