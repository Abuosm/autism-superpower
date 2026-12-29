from app.core.database import Base, engine

# Import all models so SQLAlchemy knows about them
from app.models.user import User
from app.models.learner_profile import LearnerProfile

print("Creating tables...")

Base.metadata.create_all(bind=engine)

print("Tables created successfully!")