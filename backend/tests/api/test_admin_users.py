URL = "/api/v1/admin/users"


def emails(response) -> list[str]:
    return [item["email"] for item in response.json()["items"]]


def test_customers_cannot_list_users(client, customer_headers):
    assert client.get(URL, headers=customer_headers).status_code == 403


def test_listing_requires_authentication(client):
    assert client.get(URL).status_code == 401


def test_admin_can_list_users_without_any_password_data(client, admin_headers, make_user):
    make_user(email="sita@example.com", full_name="Sita Sharma")

    response = client.get(URL, headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["total"] == 2
    for item in response.json()["items"]:
        assert "password" not in item
        assert "hashed_password" not in item


def test_search_matches_email_and_name_case_insensitively(client, admin_headers, make_user):
    make_user(email="sita@example.com", full_name="Sita Sharma")
    make_user(email="ram@example.com", full_name="Ram Thapa")
    make_user(email="other@example.com", full_name="Someone Else")

    by_name = client.get(URL, params={"search": "SHARMA"}, headers=admin_headers)
    by_email = client.get(URL, params={"search": "ram@"}, headers=admin_headers)

    assert emails(by_name) == ["sita@example.com"]
    assert emails(by_email) == ["ram@example.com"]


def test_search_treats_wildcards_literally(client, admin_headers, make_user):
    make_user(email="odd@example.com", full_name="100% Real")
    make_user(email="plain@example.com", full_name="Plain Person")

    response = client.get(URL, params={"search": "%"}, headers=admin_headers)

    assert emails(response) == ["odd@example.com"]


def test_filter_by_role(client, admin_headers, make_user):
    make_user(email="customer@example.com")

    response = client.get(URL, params={"role": "ADMIN"}, headers=admin_headers)

    assert emails(response) == ["admin@example.com"]


def test_filter_by_active_status(client, admin_headers, make_user):
    make_user(email="gone@example.com", is_active=False)

    inactive = client.get(URL, params={"is_active": "false"}, headers=admin_headers)

    assert emails(inactive) == ["gone@example.com"]


def test_default_order_is_newest_first(client, admin_headers, make_user):
    make_user(email="first@example.com")
    make_user(email="second@example.com")

    response = client.get(URL, headers=admin_headers)

    assert emails(response)[:2] == ["second@example.com", "first@example.com"]


def test_sort_by_email_ascending(client, admin_headers, make_user):
    make_user(email="bravo@example.com")
    make_user(email="alpha@example.com")

    response = client.get(
        URL,
        params={"sort_by": "email", "order": "asc"},
        headers=admin_headers,
    )

    assert emails(response) == ["admin@example.com", "alpha@example.com", "bravo@example.com"]


def test_pagination(client, admin_headers, make_user):
    for number in range(4):
        make_user(email=f"user{number}@example.com")

    response = client.get(URL, params={"page": 3, "page_size": 2}, headers=admin_headers)

    body = response.json()
    assert len(body["items"]) == 1
    assert body["total"] == 5
    assert body["pages"] == 3


def test_invalid_sort_field_is_rejected(client, admin_headers):
    response = client.get(URL, params={"sort_by": "hashed_password"}, headers=admin_headers)

    assert response.status_code == 422
