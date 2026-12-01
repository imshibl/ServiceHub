def test_refresh_rotates_and_rejects_reuse(client):
    login = client.post(
        "/api/v1/auth/register",
        json={"name": "Refresh User", "email": "refresh@example.com", "password": "Secure123!"},
    )
    assert login.status_code == 201
    old_refresh_token = login.cookies["servicehub_refresh"]

    refreshed = client.post("/api/v1/auth/refresh")
    assert refreshed.status_code == 200
    assert refreshed.json()["access_token"]
    new_refresh_token = refreshed.cookies["servicehub_refresh"]
    assert new_refresh_token != old_refresh_token

    client.cookies.set("servicehub_refresh", old_refresh_token)
    reused = client.post("/api/v1/auth/refresh")
    assert reused.status_code == 401


def test_logout_revokes_refresh_token(client):
    registered = client.post(
        "/api/v1/auth/register",
        json={"name": "Logout User", "email": "logout@example.com", "password": "Secure123!"},
    )
    assert registered.status_code == 201
    refresh_token = registered.cookies["servicehub_refresh"]

    logout = client.post("/api/v1/auth/logout")
    assert logout.status_code == 204

    client.cookies.set("servicehub_refresh", refresh_token)
    refreshed = client.post("/api/v1/auth/refresh")
    assert refreshed.status_code == 401
