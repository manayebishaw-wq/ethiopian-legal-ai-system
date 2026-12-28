"""End-to-end PostgreSQL + pgvector integration tests across auth, documents, OCR, search, RAG, cases, bookmarks, history, and admin."""

import io
import textwrap

SAMPLE_TXT = textwrap.dedent("""\
    Proclamation No. 123/2015
    A proclamation issued by the House of Peoples' Representatives

    PART I — General Provisions

    Article 1 — Definitions
    In this proclamation "legal professional" means any person licensed to practise law in Ethiopia.

    Article 2 — Scope
    This proclamation applies to all courts operating within the Federal Democratic Republic of Ethiopia.
""").encode("utf-8")


def _make_minimal_pdf(text_line: str = "Proclamation No. 555/2025 Article 1 Federal Court Jurisdiction") -> bytes:
    import pymupdf

    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), text_line)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def _upload_sample(client, headers, filename="sample.txt", content=SAMPLE_TXT, publish=False):
    return client.post(
        "/api/v1/documents/upload",
        files={"file": (filename, io.BytesIO(content), "text/plain")},
        data={"title": "Test Proclamation", "language": "en", "publish": "true" if publish else "false"},
        headers=headers,
    )


class TestHealthAndMeta:
    def test_health_and_meta_real_counts(self, client):
        r = client.get("/api/v1/health")
        assert r.status_code == 200
        assert r.json()["database"] == "ok"

        m = client.get("/api/v1/meta")
        assert m.status_code == 200
        data = m.json()
        assert len(data["categories"]) >= 8
        assert "stats" in data
        assert data["stats"]["total_court_cases"] == 0


class TestAuthSecurity:
    def test_register_login_refresh_logout_and_profile(self, client):
        email = "researcher@ethiolaw.et"
        reg = client.post(
            "/api/v1/auth/register",
            json={"email": email, "password": "StrongPassword99!", "full_name": "Selam T.", "preferred_language": "am"},
        )
        assert reg.status_code == 200
        body = reg.json()
        assert body["role"] == "user"
        access = body["access_token"]
        refresh = body["refresh_token"]
        headers = {"Authorization": f"Bearer {access}"}

        me = client.get("/api/v1/users/me", headers=headers)
        assert me.status_code == 200
        assert me.json()["preferred_language"] == "am"

        upd = client.patch("/api/v1/users/me", json={"full_name": "Selam Tesfaye"}, headers=headers)
        assert upd.status_code == 200
        assert upd.json()["full_name"] == "Selam Tesfaye"

        ref = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh})
        assert ref.status_code == 200
        new_refresh = ref.json()["refresh_token"]
        assert new_refresh != refresh

        # Old refresh token must be rejected after rotation
        old = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh})
        assert old.status_code == 401

        out = client.post("/api/v1/auth/logout", json={"refresh_token": new_refresh})
        assert out.status_code == 200

        after_out = client.post("/api/v1/auth/refresh", json={"refresh_token": new_refresh})
        assert after_out.status_code == 401

    def test_rbac_admin_endpoints_protected(self, client, user_headers):
        client.cookies.clear()
        assert client.get("/api/v1/admin/dashboard").status_code == 401
        assert client.get("/api/v1/admin/dashboard", headers=user_headers).status_code == 403
        assert client.get("/api/v1/admin/audit-logs", headers=user_headers).status_code == 403


class TestDocumentsAndVerification:
    def test_corrupt_and_empty_pdf_rejected(self, client, admin_headers):
        r1 = client.post(
            "/api/v1/documents/upload",
            files={"file": ("empty.pdf", io.BytesIO(b""), "application/pdf")},
            headers=admin_headers,
        )
        assert r1.status_code == 422

        r2 = client.post(
            "/api/v1/documents/upload",
            files={"file": ("corrupt.pdf", io.BytesIO(b"not a pdf"), "application/pdf")},
            headers=admin_headers,
        )
        assert r2.status_code == 422

    def test_upload_needs_review_then_verify_and_publish(self, client, admin_headers):
        up = _upload_sample(client, admin_headers, publish=False)
        assert up.status_code == 200, up.text
        doc = up.json()
        doc_id = doc["id"]
        assert doc["processing_status"] == "needs_review"
        assert doc["verification_status"] == "unverified"

        # Unverified/unpublished doc must NOT appear in public list
        pub_before = client.get("/api/v1/documents")
        assert all(item["id"] != doc_id for item in pub_before.json()["items"])

        # Cannot publish if not verified
        bad_pub = client.patch(
            f"/api/v1/admin/documents/{doc_id}/verify",
            json={"verification_status": "unverified", "publish": True},
            headers=admin_headers,
        )
        assert bad_pub.status_code == 409

        # Verify + publish succeeds
        ok_pub = client.patch(
            f"/api/v1/admin/documents/{doc_id}/verify",
            json={"verification_status": "verified", "publish": True},
            headers=admin_headers,
        )
        assert ok_pub.status_code == 200
        assert ok_pub.json()["processing_status"] == "published"

        pub_after = client.get("/api/v1/documents")
        assert any(item["id"] == doc_id for item in pub_after.json()["items"])

    def test_pdf_pymupdf_extraction_and_page_view(self, client, admin_headers):
        pdf_bytes = _make_minimal_pdf()
        r = client.post(
            "/api/v1/documents/upload",
            files={"file": ("federal_law.pdf", io.BytesIO(pdf_bytes), "application/pdf")},
            data={"title": "Federal Court PDF", "publish": "true"},
            headers=admin_headers,
        )
        assert r.status_code == 200, r.text
        doc_id = r.json()["id"]
        assert r.json()["extraction_method"] == "pymupdf"

        page = client.get(f"/api/v1/documents/{doc_id}/pages/1")
        assert page.status_code == 200
        assert "Jurisdiction" in page.json()["text"]
        assert page.json()["image_available"] is True

        img = client.get(f"/api/v1/documents/{doc_id}/pages/1/image")
        assert img.status_code == 200
        assert img.headers["content-type"] == "image/png"


class TestSearchAssistantCasesBookmarksAndAdmin:
    def test_full_research_workflow(self, client, admin_headers, user_headers):
        up = _upload_sample(client, admin_headers, filename="workflow.txt", publish=True)
        assert up.status_code == 200
        doc_id = up.json()["id"]

        # Hybrid search records search history for authenticated user
        sr = client.post(
            "/api/v1/search",
            json={"query": "Article 2 federal courts", "document_type": "proclamation"},
            headers=user_headers,
        )
        assert sr.status_code == 200, sr.text
        hits = sr.json()["results"]
        assert len(hits) >= 1
        assert hits[0]["document_id"] == doc_id
        assert 0.0 <= hits[0]["score"] <= 1.0

        # Suggestions endpoint returns real DB suggestions
        sug = client.get("/api/v1/search/suggestions?q=Test")
        assert sug.status_code == 200
        assert len(sug.json()) >= 1

        # Search history saved
        hist = client.get("/api/v1/history", headers=user_headers)
        assert hist.status_code == 200
        assert len(hist.json()) >= 1

        # Bookmark document
        bm = client.post("/api/v1/bookmarks", json={"document_id": doc_id, "notes": "Key scope"}, headers=user_headers)
        assert bm.status_code == 201
        bm_id = bm.json()["id"]
        assert len(client.get("/api/v1/bookmarks", headers=user_headers).json()) == 1
        assert client.delete(f"/api/v1/bookmarks/{bm_id}", headers=user_headers).status_code == 204

        # Grounded RAG assistant saves conversation
        ask = client.post(
            "/api/v1/assistant/ask",
            json={"question": "What courts does Proclamation 123/2015 apply to?"},
            headers=user_headers,
        )
        assert ask.status_code == 200, ask.text
        ans = ask.json()
        assert ans["conversation_id"] is not None
        assert len(ans["citations"]) >= 1
        assert "disclaimer" in ans

        convs = client.get("/api/v1/assistant/conversations", headers=user_headers)
        assert convs.status_code == 200
        assert len(convs.json()) == 1

        # Court cases initially empty with honest notice
        empty_cases = client.get("/api/v1/cases")
        assert empty_cases.status_code == 200
        assert empty_cases.json()["collection_populated"] is False
        assert "not yet populated" in empty_cases.json()["notice"].lower()

        # Admin imports authentic case record linked to proclamation with Cassation volume
        created_case = client.post(
            "/api/v1/admin/cases",
            json={
                "court_name": "Federal Supreme Court",
                "court_level": "Federal Supreme Court Cassation Division",
                "volume_number": "Vol. 24",
                "case_number": "CASS-TEST-001",
                "case_title": "Test Reference Verification Case",
                "subject": "Jurisdiction",
                "language": "en",
                "summary": "Imported test record for API verification.",
                "verification_status": "verified",
                "references": [{"document_id": doc_id, "article_number": "Article 2"}],
            },
            headers=admin_headers,
        )
        assert created_case.status_code == 201, created_case.text
        case_id = created_case.json()["id"]
        assert created_case.json()["volume_number"] == "Vol. 24"

        case_search = client.post("/api/v1/cases/search", json={"query": "CASS-TEST-001", "volume_number": "24"})
        assert case_search.status_code == 200
        assert case_search.json()["total"] == 1
        assert case_search.json()["collection_populated"] is True

        # Catalogue metadata, smart suggestions, and document volume search
        meta_res = client.get("/api/v1/meta")
        assert meta_res.status_code == 200
        meta_json = meta_res.json()
        assert len(meta_json["legal_codes"]) == 7
        assert len(meta_json["negarit_gazeta_laws"]) == 10
        assert len(meta_json["cassation_volumes"]) == 26
        assert "Federal Negarit Gazeta" in (meta_json["commencement_clause"] or "")

        sug_cyber = client.get("/api/v1/search/suggestions?q=cyber")
        assert sug_cyber.status_code == 200
        assert any("958/2016" in s["text"] or "1072/2018" in s["text"] for s in sug_cyber.json())

        zero_search = client.post("/api/v1/search", json={"query": "hate speech disinformation"})
        assert zero_search.status_code == 200
        assert any("1185/2020" in s["text"] for s in zero_search.json()["suggestions"])

        case_detail = client.get(f"/api/v1/cases/{case_id}")
        assert case_detail.status_code == 200
        assert len(case_detail.json()["references"]) == 1

        # Cross-lingual Amharic search matches indexed English jurisdiction proclamation
        am_search = client.post("/api/v1/search", json={"query": "ፍርድ ቤት አንቀጽ 2"})
        assert am_search.status_code == 200
        am_data = am_search.json()
        assert am_data["total_candidates"] >= 1
        assert len(am_data["results"]) >= 1
        assert am_data["results"][0]["repeal_status"] == "in_force"

        # Import second court case with PII (Proclamation No. 1321/2024 redaction) and compare similarity
        second_case = client.post(
            "/api/v1/admin/cases",
            json={
                "court_name": "Federal Supreme Court",
                "court_level": "Federal Supreme Court Cassation Division",
                "volume_number": "Vol. 25",
                "case_number": "CASS-TEST-002",
                "case_title": "Appellate Jurisdiction Verification Case",
                "subject": "Jurisdiction",
                "language": "en",
                "summary": "Appellant: Kebede Tadesse; Phone: +251911223344; Court: Federal Supreme Court; jurisdiction ruling.",
                "judgment_text": "Witness: Hanna Bekele; Federal Prosecutor filed appeal on jurisdiction.",
                "verification_status": "verified",
                "anonymize_personal_data": True,
                "references": [{"document_id": doc_id, "article_number": "Article 2"}],
            },
            headers=admin_headers,
        )
        assert second_case.status_code == 201, second_case.text
        second_id = second_case.json()["id"]
        assert "Kebede Tadesse" not in (second_case.json()["summary"] or "")
        assert "+251911223344" not in (second_case.json()["summary"] or "")
        assert "[REDACTED PARTY]" in (second_case.json()["summary"] or "")

        sim_res = client.get(f"/api/v1/cases/{second_id}/similar")
        assert sim_res.status_code == 200
        sim_items = sim_res.json()
        assert len(sim_items) == 1
        assert sim_items[0]["case"]["id"] == case_id
        assert sim_items[0]["similarity_score"] > 0.0
        assert len(sim_items[0]["similarities"]) >= 1

        # Admin dashboard reflects real database counts
        dash = client.get("/api/v1/admin/dashboard", headers=admin_headers)
        assert dash.status_code == 200
        dd = dash.json()
        assert dd["total_documents"] >= 1
        assert dd["published_documents"] >= 1
        assert dd["total_court_decisions"] == 2
        assert dd["total_searches"] >= 2

        # Processing jobs and audit logs populated
        assert len(client.get("/api/v1/admin/processing", headers=admin_headers).json()) >= 1
        assert len(client.get("/api/v1/admin/audit-logs", headers=admin_headers).json()) >= 1

        # User dashboard real counts
        udash = client.get("/api/v1/users/me/dashboard", headers=user_headers)
        assert udash.status_code == 200
        assert udash.json()["searches_count"] >= 1
        assert udash.json()["conversations_count"] == 1


class TestBusinessModelSubscriptionsAndPayments:
    def test_plans_gating_telebirr_chapa_orgs_and_admin_billing(self, client, admin_headers, user_headers):
        # 1. All 6 plans seeded cleanly
        plans_res = client.get("/api/v1/billing/plans")
        assert plans_res.status_code == 200
        plans = plans_res.json()
        assert [p["code"] for p in plans] == [
            "free",
            "premium",
            "professional",
            "law_firm",
            "university",
            "enterprise",
        ]

        # Publish a sample proclamation and court case so gated endpoints have targets
        up = _upload_sample(client, admin_headers, filename="plan_gate.txt", publish=True)
        assert up.status_code == 200
        doc_id = up.json()["id"]
        c_res = client.post(
            "/api/v1/admin/cases",
            json={
                "court_name": "Federal Supreme Court",
                "court_level": "Federal Supreme Court Cassation Division",
                "case_number": "BILLING-CASE-1",
                "case_title": "Plan Gating Case",
                "subject": "Jurisdiction",
                "language": "en",
                "summary": "Federal courts jurisdiction precedent.",
                "verification_status": "verified",
                "references": [],
            },
            headers=admin_headers,
        )
        assert c_res.status_code == 201
        case_id = c_res.json()["id"]

        # 2. Free user can run basic search, but Advanced AI Search / Doc Analysis / Pro Compare return 402
        basic = client.post(
            "/api/v1/search",
            json={"query": "Proclamation 123/2015", "search_mode": "basic"},
            headers=user_headers,
        )
        assert basic.status_code == 200
        assert basic.json()["total_candidates"] >= 1

        adv_denied = client.post(
            "/api/v1/search",
            json={"query": "Proclamation 123/2015", "search_mode": "advanced"},
            headers=user_headers,
        )
        assert adv_denied.status_code == 402
        assert adv_denied.json()["required_plan"] == "premium"

        ana_denied = client.post(f"/api/v1/documents/{doc_id}/analyze", headers=user_headers)
        assert ana_denied.status_code == 402
        cmp_denied = client.post(f"/api/v1/cases/{case_id}/deep-compare", headers=user_headers)
        assert cmp_denied.status_code == 402

        # Free monthly AI question quota = 5 -> 6th fails with 402 QUOTA_EXCEEDED
        for idx in range(5):
            r = client.post(
                "/api/v1/assistant/ask",
                json={"question": f"What courts apply {idx}?"},
                headers=user_headers,
            )
            assert r.status_code == 200, r.text
        q6 = client.post("/api/v1/assistant/ask", json={"question": "Quota check 6"}, headers=user_headers)
        assert q6.status_code == 402
        assert q6.json()["code"] == "QUOTA_EXCEEDED"

        # 3. Ethiopian payment checkout via Telebirr validates phone and activates Premium in sandbox
        bad_phone = client.post(
            "/api/v1/billing/checkout",
            json={"plan_code": "premium", "provider": "telebirr", "phone_number": "12345"},
            headers=user_headers,
        )
        assert bad_phone.status_code == 422

        checkout = client.post(
            "/api/v1/billing/checkout",
            json={
                "plan_code": "premium",
                "provider": "telebirr",
                "billing_cycle": "monthly",
                "currency": "ETB",
                "phone_number": "0911223344",
            },
            headers=user_headers,
        )
        assert checkout.status_code == 200, checkout.text
        tx_ref = checkout.json()["payment"]["tx_ref"]
        assert checkout.json()["payment"]["amount"] == 490.0

        confirmed = client.post(f"/api/v1/billing/payments/{tx_ref}/confirm-sandbox", headers=user_headers)
        assert confirmed.status_code == 200
        assert confirmed.json()["plan"]["code"] == "premium"

        # Now Advanced AI search & Document Analysis succeed
        assert client.post(
            "/api/v1/search",
            json={"query": "Proclamation 123/2015", "search_mode": "advanced"},
            headers=user_headers,
        ).status_code == 200
        ana_ok = client.post(f"/api/v1/documents/{doc_id}/analyze", headers=user_headers)
        assert ana_ok.status_code == 200
        assert "repeal_status" in ana_ok.json()

        # 4. Upgrade to Enterprise via Chapa webhook -> creates Organization, Private Collection, Seat & API Key
        ent_co = client.post(
            "/api/v1/billing/checkout",
            json={
                "plan_code": "enterprise",
                "provider": "chapa",
                "billing_cycle": "yearly",
                "currency": "ETB",
                "organization_name": "Abyssinia Legal Group",
            },
            headers=user_headers,
        )
        assert ent_co.status_code == 200
        chapa_ref = ent_co.json()["payment"]["tx_ref"]

        wh = client.post(
            "/api/v1/billing/webhooks/chapa",
            json={"tx_ref": chapa_ref, "status": "success", "reference": "CHAPA-REF-991"},
        )
        assert wh.status_code == 200

        orgs = client.get("/api/v1/organizations/me", headers=user_headers).json()
        assert len(orgs) == 1
        org_id = orgs[0]["id"]

        # Upload private Enterprise document & search it via Enterprise REST X-API-Key
        priv_up = client.post(
            "/api/v1/documents/upload",
            files={"file": ("private_policy.txt", io.BytesIO(b"Article 1 Confidential Arbitration Charter Ethiopia."), "text/plain")},
            data={"title": "Private Arbitration Charter", "publish": "true", "visibility": "organization"},
            headers=user_headers,
        )
        assert priv_up.status_code == 200, priv_up.text
        assert priv_up.json()["visibility"] == "organization"

        key_res = client.post(f"/api/v1/organizations/{org_id}/api-keys", json={"name": "ERP Key"}, headers=user_headers)
        assert key_res.status_code == 201
        raw_api_key = key_res.json()["raw_key"]

        api_search = client.post(
            "/api/v1/search",
            json={
                "query": "Confidential Arbitration Charter",
                "search_mode": "custom_ai",
                "collection_scope": "private",
            },
            headers={"X-API-Key": raw_api_key},
        )
        assert api_search.status_code == 200
        assert any("Arbitration Charter" in h["title"] for h in api_search.json()["results"])

        # 5. Admin billing endpoints reflect real subscriptions, payments, orgs, and revenue
        assert len(client.get("/api/v1/admin/plans", headers=admin_headers).json()) == 6
        assert len(client.get("/api/v1/admin/subscriptions", headers=admin_headers).json()) >= 2
        assert len(client.get("/api/v1/admin/payments", headers=admin_headers).json()) >= 2
        assert len(client.get("/api/v1/admin/organizations", headers=admin_headers).json()) == 1
        dash = client.get("/api/v1/admin/dashboard", headers=admin_headers).json()
        assert dash["monthly_revenue_etb"] >= 250490.0
        assert dash["total_organizations"] == 1

        # Downgrade to Free removes paid entitlement
        down = client.post("/api/v1/billing/subscribe", json={"plan_code": "free"}, headers=user_headers)
        assert down.status_code == 200
        assert down.json()["plan"]["code"] == "free"
