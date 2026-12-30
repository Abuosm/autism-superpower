import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.main import app
from app.models import (
    User,
    LearnerProfile,
    LearningGoal,
    GoalActivityMapping,
    LearningCategory,
    LearningLesson,
)


def create_generated_pathway(
    client,
    headers,
    goal_title="Ordering food at a cafe",
):
    goal_response = client.post(
        "/api/v1/pathways/goals",
        headers=headers,
        json={
            "title": goal_title,
            "description": "Practise ordering food independently.",
        },
    )

    assert goal_response.status_code == 201

    goal_id = goal_response.json()["id"]

    mapping_response = client.post(
        f"/api/v1/pathways/goals/{goal_id}/activities",
        headers=headers,
        json={
            "activity_type": "social_scenario",
            "activity_key": "cafe-order",
            "relevance_weight": 0.9,
            "preference_requirements": {
                "soft": {
                    "learning_preferences.pace": "self_paced"
                }
            },
        },
    )

    assert mapping_response.status_code == 201

    generation_response = client.post(
        f"/api/v1/pathways/goals/{goal_id}/generate",
        headers=headers,
    )

    assert generation_response.status_code == 201

    return goal_id, generation_response.json()["pathway"]


def create_goal(client, headers, title="API validation goal"):
    response = client.post(
        "/api/v1/pathways/goals",
        headers=headers,
        json={"title": title},
    )

    assert response.status_code == 201
    return response.json()["id"]


def test_pathway_endpoint_requires_authentication(client):
    response = client.get("/api/v1/pathways/1")
    assert response.status_code == 401


def test_create_goal_map_activity_and_generate_pathway(
    client,
    api_users,
    auth_headers,
):
    headers = auth_headers(api_users["learner_one"])

    goal_id, pathway = create_generated_pathway(client, headers)

    assert goal_id > 0
    assert pathway["goal_id"] == goal_id
    assert pathway["learner_id"] == api_users["learner_one"].id
    assert pathway["status"] == "proposed"
    assert len(pathway["steps"]) == 1
    assert pathway["steps"][0]["activity_key"] == "cafe-order"
    assert pathway["steps"][0]["status"] == "proposed"


def test_retrieve_existing_pathway(
    client,
    api_users,
    auth_headers,
):
    headers = auth_headers(api_users["learner_one"])

    _, pathway = create_generated_pathway(client, headers)

    response = client.get(
        f"/api/v1/pathways/{pathway['id']}",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["id"] == pathway["id"]
    assert response.json()["status"] == "proposed"


def test_learner_can_accept_start_and_complete_activity(
    client,
    api_users,
    auth_headers,
):
    headers = auth_headers(api_users["learner_one"])

    _, pathway = create_generated_pathway(client, headers)

    pathway_id = pathway["id"]
    step_id = pathway["steps"][0]["id"]

    accept_response = client.post(
        f"/api/v1/pathways/{pathway_id}/actions",
        headers=headers,
        json={
            "action": "accept",
            "idempotency_key": "api-accept-001",
        },
    )

    assert accept_response.status_code == 200
    assert accept_response.json()["pathway"]["status"] == "active"

    start_response = client.post(
        f"/api/v1/pathways/{pathway_id}/actions",
        headers=headers,
        json={
            "action": "start",
            "step_id": step_id,
            "idempotency_key": "api-start-001",
        },
    )

    assert start_response.status_code == 200
    assert (
        start_response.json()["pathway"]["steps"][0]["status"]
        == "in_progress"
    )

    complete_response = client.post(
        f"/api/v1/pathways/{pathway_id}/actions",
        headers=headers,
        json={
            "action": "complete",
            "step_id": step_id,
            "idempotency_key": "api-complete-001",
        },
    )

    assert complete_response.status_code == 200
    assert complete_response.json()["pathway"]["status"] == "completed"
    assert (
        complete_response.json()["pathway"]["steps"][0]["status"]
        == "completed"
    )


def test_api_action_idempotency(
    client,
    api_users,
    auth_headers,
):
    headers = auth_headers(api_users["learner_one"])

    _, pathway = create_generated_pathway(client, headers)

    url = f"/api/v1/pathways/{pathway['id']}/actions"

    payload = {
        "action": "accept",
        "idempotency_key": "api-idempotency-001",
    }

    first_response = client.post(url, headers=headers, json=payload)
    second_response = client.post(url, headers=headers, json=payload)

    assert first_response.status_code == 200
    assert second_response.status_code == 200
    assert (
        first_response.json()["event_id"]
        == second_response.json()["event_id"]
    )
    assert first_response.json()["replayed"] is False
    assert second_response.json()["replayed"] is True


def test_learner_cannot_access_another_learners_pathway(
    client,
    api_users,
    auth_headers,
):
    learner_one_headers = auth_headers(api_users["learner_one"])
    learner_two_headers = auth_headers(api_users["learner_two"])

    _, pathway = create_generated_pathway(client, learner_one_headers)

    response = client.get(
        f"/api/v1/pathways/{pathway['id']}",
        headers=learner_two_headers,
    )

    assert response.status_code == 404


def test_learner_cannot_modify_another_learners_pathway(
    client,
    api_users,
    auth_headers,
):
    learner_one_headers = auth_headers(api_users["learner_one"])
    learner_two_headers = auth_headers(api_users["learner_two"])

    _, pathway = create_generated_pathway(client, learner_one_headers)

    response = client.post(
        f"/api/v1/pathways/{pathway['id']}/actions",
        headers=learner_two_headers,
        json={
            "action": "accept",
            "idempotency_key": "unauthorized-action-001",
        },
    )

    assert response.status_code == 404


def test_learner_cannot_add_activity_to_another_learners_goal(
    client,
    api_users,
    auth_headers,
):
    learner_one_headers = auth_headers(api_users["learner_one"])
    learner_two_headers = auth_headers(api_users["learner_two"])

    goal_id, _ = create_generated_pathway(client, learner_one_headers)

    response = client.post(
        f"/api/v1/pathways/goals/{goal_id}/activities",
        headers=learner_two_headers,
        json={
            "activity_type": "social_scenario",
            "activity_key": "unauthorized-scenario",
            "relevance_weight": 0.5,
        },
    )

    assert response.status_code == 404


def test_non_learner_role_cannot_create_learning_goal(
    client,
    api_users,
    auth_headers,
):
    headers = auth_headers(api_users["educator"])

    response = client.post(
        "/api/v1/pathways/goals",
        headers=headers,
        json={"title": "Unauthorized goal"},
    )

    assert response.status_code == 403


def test_invalid_pathway_action_returns_validation_error(
    client,
    api_users,
    auth_headers,
):
    headers = auth_headers(api_users["learner_one"])

    response = client.post(
        "/api/v1/pathways/1/actions",
        headers=headers,
        json={"action": "dance"},
    )

    assert response.status_code == 422


def test_invalid_goal_returns_validation_error(
    client,
    api_users,
    auth_headers,
):
    headers = auth_headers(api_users["learner_one"])

    response = client.post(
        "/api/v1/pathways/goals",
        headers=headers,
        json={"title": " "},
    )

    assert response.status_code == 422


def test_unknown_goal_returns_not_found(
    client,
    api_users,
    auth_headers,
):
    headers = auth_headers(api_users["learner_one"])

    response = client.post(
        "/api/v1/pathways/goals/999999/activities",
        headers=headers,
        json={
            "activity_type": "social_scenario",
            "activity_key": "cafe-order",
        },
    )

    assert response.status_code == 404


def test_registration_and_login_produce_working_jwt(client):
    registration_response = client.post(
        "/api/v1/register",
        json={
            "full_name": "Integration Test Learner",
            "email": "integration-learner@example.com",
            "password": "IntegrationPassword123",
            "role": "learner",
        },
    )

    assert registration_response.status_code == 201

    registered_user = registration_response.json()

    assert registered_user["role"] == "learner"
    assert registered_user["is_active"] is True
    assert "password_hash" not in registered_user

    login_response = client.post(
        "/api/v1/login",
        json={
            "email": "integration-learner@example.com",
            "password": "IntegrationPassword123",
        },
    )

    assert login_response.status_code == 200

    login_data = login_response.json()

    assert login_data["token_type"] == "bearer"
    assert login_data["access_token"]
    assert login_data["user"]["email"] == "integration-learner@example.com"

    headers = {
        "Authorization": f"Bearer {login_data['access_token']}"
    }

    goal_response = client.post(
        "/api/v1/pathways/goals",
        headers=headers,
        json={"title": "Login integration test goal"},
    )

    assert goal_response.status_code == 201


def test_invalid_login_is_rejected(client):
    response = client.post(
        "/api/v1/login",
        json={
            "email": "missing-user@example.com",
            "password": "IncorrectPassword123",
        },
    )

    assert response.status_code == 401


@pytest.mark.parametrize(
    ("activity_type", "activity_key"),
    [
        ("social_scenario", "unknown-social-scenario"),
        ("expression_activity", "unknown-expression-activity"),
        ("ar_activity", "unknown-ar-object"),
    ],
)
def test_unknown_registered_activity_returns_not_found(
    client,
    api_users,
    auth_headers,
    activity_type,
    activity_key,
):
    headers = auth_headers(api_users["learner_one"])
    goal_id = create_goal(client, headers)

    response = client.post(
        f"/api/v1/pathways/goals/{goal_id}/activities",
        headers=headers,
        json={
            "activity_type": activity_type,
            "activity_key": activity_key,
        },
    )

    assert response.status_code == 404


@pytest.mark.parametrize(
    "preference_requirements",
    [
        {"unknown_preferences": {"some.path": "value"}},
        {"hard": ["not", "an", "object"]},
        {"soft": "not-an-object"},
        {"hard": {"unknown_preferences.motion": "reduced"}},
        {"hard": {"sensory_preferences..motion": "reduced"}},
        {"soft": {"": "value"}},
    ],
)
def test_invalid_preference_requirements_return_422(
    client,
    api_users,
    auth_headers,
    preference_requirements,
):
    headers = auth_headers(api_users["learner_one"])
    goal_id = create_goal(client, headers)

    response = client.post(
        f"/api/v1/pathways/goals/{goal_id}/activities",
        headers=headers,
        json={
            "activity_type": "social_scenario",
            "activity_key": "cafe-order",
            "preference_requirements": preference_requirements,
        },
    )

    assert response.status_code == 422


def test_unknown_lesson_mapping_returns_not_found(
    client,
    api_users,
    auth_headers,
):
    headers = auth_headers(api_users["learner_one"])
    goal_id = create_goal(client, headers)

    response = client.post(
        f"/api/v1/pathways/goals/{goal_id}/activities",
        headers=headers,
        json={
            "activity_type": "lesson",
            "activity_key": "lesson-that-does-not-exist",
        },
    )

    assert response.status_code == 404


def test_unpublished_lesson_mapping_returns_not_found(
    client,
    db,
    api_users,
    auth_headers,
):
    category = LearningCategory(
        name="Test Category",
        slug="test-category",
        description="Test category for API validation.",
        sort_order=1,
        is_active=True,
    )
    db.add(category)
    db.flush()

    lesson = LearningLesson(
        slug="unpublished-test-lesson",
        title="Unpublished Test Lesson",
        category_id=category.id,
        duration_minutes=5,
        color="#FFFFFF",
        summary="A test lesson.",
        sections=[],
        activity="A test activity.",
        sort_order=1,
        is_published=False,
    )
    db.add(lesson)
    db.flush()

    headers = auth_headers(api_users["learner_one"])
    goal_id = create_goal(client, headers)

    response = client.post(
        f"/api/v1/pathways/goals/{goal_id}/activities",
        headers=headers,
        json={
            "activity_type": "lesson",
            "activity_key": lesson.slug,
        },
    )

    assert response.status_code == 404


def test_lesson_in_inactive_category_mapping_returns_not_found(
    client,
    db,
    api_users,
    auth_headers,
):
    category = LearningCategory(
        name="Inactive Test Category",
        slug="inactive-test-category",
        description="Inactive category for API validation.",
        sort_order=1,
        is_active=False,
    )
    db.add(category)
    db.flush()

    lesson = LearningLesson(
        slug="inactive-category-test-lesson",
        title="Inactive Category Test Lesson",
        category_id=category.id,
        duration_minutes=5,
        color="#FFFFFF",
        summary="A test lesson.",
        sections=[],
        activity="A test activity.",
        sort_order=1,
        is_published=True,
    )
    db.add(lesson)
    db.flush()

    headers = auth_headers(api_users["learner_one"])
    goal_id = create_goal(client, headers)

    response = client.post(
        f"/api/v1/pathways/goals/{goal_id}/activities",
        headers=headers,
        json={
            "activity_type": "lesson",
            "activity_key": lesson.slug,
        },
    )

    assert response.status_code == 404
