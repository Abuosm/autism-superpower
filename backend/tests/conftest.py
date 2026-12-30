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
)


@pytest.fixture()
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSessionLocal = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )

    Base.metadata.create_all(bind=engine)

    session = TestingSessionLocal()

    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def client(db):
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.pop(get_db, None)


@pytest.fixture()
def pathway_data(db):
    learner = User(
        full_name="Test Learner",
        email="test-learner@example.com",
        password_hash="test-password-hash",
        role="learner",
        is_active=True,
    )

    db.add(learner)
    db.flush()

    profile = LearnerProfile(
        user_id=learner.id,
        communication_preferences={"style": "simple"},
        sensory_preferences={
            "motion": "reduced",
            "sound": "off",
        },
        learning_preferences={"pace": "self_paced"},
    )

    db.add(profile)
    db.flush()

    goal = LearningGoal(
        learner_id=learner.id,
        title="Ordering food at a cafe",
        description="Practise ordering food in a cafe.",
        is_active=True,
    )

    db.add(goal)
    db.flush()

    mappings = [
        GoalActivityMapping(
            goal_id=goal.id,
            activity_type="social_scenario",
            activity_key="cafe-order",
            relevance_weight=0.8,
            preference_requirements={
                "hard": {
                    "sensory_preferences.motion": "reduced"
                },
                "soft": {
                    "learning_preferences.pace": "self_paced"
                },
            },
            is_active=True,
        ),
        GoalActivityMapping(
            goal_id=goal.id,
            activity_type="ar_activity",
            activity_key="cafe-object",
            relevance_weight=1.0,
            preference_requirements={
                "hard": {
                    "sensory_preferences.sound": "on"
                }
            },
            is_active=True,
        ),
        GoalActivityMapping(
            goal_id=goal.id,
            activity_type="expression_activity",
            activity_key="expression-basics-v1",
            relevance_weight=0.7,
            preference_requirements={
                "soft": {
                    "learning_preferences.pace": "slow"
                }
            },
            is_active=True,
        ),
    ]

    db.add_all(mappings)
    db.flush()

    return {
        "learner": learner,
        "profile": profile,
        "goal": goal,
        "mappings": mappings,
    }


@pytest.fixture()
def api_users(db):
    learner_one = User(
        full_name="Learner One",
        email="learner-one@example.com",
        password_hash="test-password-hash",
        role="learner",
        is_active=True,
    )

    learner_two = User(
        full_name="Learner Two",
        email="learner-two@example.com",
        password_hash="test-password-hash",
        role="learner",
        is_active=True,
    )

    educator = User(
        full_name="Test Educator",
        email="educator@example.com",
        password_hash="test-password-hash",
        role="educator",
        is_active=True,
    )

    db.add_all([learner_one, learner_two, educator])
    db.flush()

    profiles = [
        LearnerProfile(
            user_id=learner_one.id,
            communication_preferences={"style": "simple"},
            sensory_preferences={
                "motion": "reduced",
                "sound": "off",
            },
            learning_preferences={"pace": "self_paced"},
        ),
        LearnerProfile(
            user_id=learner_two.id,
            communication_preferences={"style": "simple"},
            sensory_preferences={
                "motion": "reduced",
                "sound": "off",
            },
            learning_preferences={"pace": "self_paced"},
        ),
    ]

    db.add_all(profiles)
    db.flush()

    return {
        "learner_one": learner_one,
        "learner_two": learner_two,
        "educator": educator,
    }


@pytest.fixture()
def auth_headers():
    def create_headers(user):
        token = create_access_token(user.id)

        return {
            "Authorization": f"Bearer {token}"
        }

    return create_headers