from app.core.security import create_access_token


def auth_header(user_id: int) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


def test_full_billing_partial_payment_and_warranty_reopen(client, seed_actors):
    res_headers = auth_header(seed_actors["resident"].id)
    tech_headers = auth_header(seed_actors["tech"].id)

    # 1. Resident creates request with ₹50 advance paid
    create_resp = client.post(
        "/requests",
        headers=res_headers,
        json={
            "title": "Kitchen sink leak",
            "description": "Pipe joint dripping continuously under sink.",
            "category_id": seed_actors["category"].id,
            "subcategory_id": seed_actors["subcategory"].id,
            "quantity": 1,
            "address_id": seed_actors["address"].id,
            "advance_paid": 50,
        },
    )
    assert create_resp.status_code == 201
    req_id = create_resp.json()["id"]

    # 2. Technician accepts and starts work
    assert (
        client.post(f"/requests/{req_id}/accept", headers=tech_headers).status_code
        == 200
    )
    assert (
        client.patch(
            f"/requests/{req_id}/status",
            headers=tech_headers,
            json={"status": "in_progress"},
        ).status_code
        == 200
    )

    # 3. Technician closes & bills with ₹320 extra part (Total 470 - 50 advance = 420 due)
    bill_resp = client.post(
        f"/requests/{req_id}/complete-and-bill",
        headers=tech_headers,
        json={
            "extra_items": [{"name": "Brass Valve", "amount": 320}],
            "work_notes": "Replaced faulty valve.",
            "collected_on_site": False,
        },
    )
    assert bill_resp.status_code == 200
    bill = bill_resp.json()["bill"]
    assert float(bill["final_total"]) == 470.0
    assert float(bill["balance_due"]) == 420.0
    assert bill["payment_status"] == "pending"

    # 4. Resident pays ₹200 partial, then ₹220 remaining balance
    p1 = client.post(
        f"/bills/{bill['id']}/pay",
        headers=res_headers,
        json={
            "payment_method": "upi_app",
            "amount_paid": 200,
            "transaction_ref": "UTR111",
        },
    )
    assert p1.status_code == 200
    assert p1.json()["payment_status"] == "partial"
    assert float(p1.json()["balance_due"]) == 220.0

    p2 = client.post(
        f"/bills/{bill['id']}/pay",
        headers=res_headers,
        json={"payment_method": "qr_code", "transaction_ref": "UTR222"},
    )
    assert p2.status_code == 200
    assert p2.json()["payment_status"] == "paid"
    assert float(p2.json()["balance_due"]) == 0.0

    # 5. Resident reopens within 7-day warranty window
    reopen_resp = client.post(
        f"/requests/{req_id}/reopen",
        headers=res_headers,
        json={"reason": "Slight drip returned after 2 hours"},
    )
    assert reopen_resp.status_code == 200
    assert reopen_resp.json()["status"] == "reopened"
