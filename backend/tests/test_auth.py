from app.db.models.user import UserRole


def test_register_and_me(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"name": "Test Customer", "email": "CUSTOMER@example.com", "password": "Secure123!"},
    )
    assert response.status_code == 201
    token = response.json()["access_token"]

    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "customer@example.com"
    assert me.json()["role"] == UserRole.CUSTOMER


def test_duplicate_email(client):
    payload = {"name": "First", "email": "duplicate@example.com", "password": "Secure123!"}
    assert client.post("/api/v1/auth/register", json=payload).status_code == 201
    assert client.post("/api/v1/auth/register", json=payload).status_code == 409


def test_login_failure_and_success(client):
    payload = {"name": "Login User", "email": "login@example.com", "password": "Secure123!"}
    client.post("/api/v1/auth/register", json=payload)
    assert client.post("/api/v1/auth/login", json={"email": payload["email"], "password": "wrong"}).status_code == 401
    assert client.post("/api/v1/auth/login", json={"email": payload["email"], "password": "Secure123!"}).status_code == 200
