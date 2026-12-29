
import getpass
import sys

from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.user import User


def create_admin():
    print("\n=== Autism Superpower: Admin Setup ===\n")

    full_name = input("Enter admin full name: ").strip()
    email = input("Enter admin email: ").strip().lower()

    if not full_name or not email:
        print("Name and email are required.")
        sys.exit(1)

    password = getpass.getpass("Enter admin password: ")
    confirm_password = getpass.getpass("Confirm admin password: ")

    if len(password) < 12:
        print("Password must contain at least 12 characters.")
        sys.exit(1)

    if password != confirm_password:
        print("Passwords do not match.")
        sys.exit(1)

    db = SessionLocal()

    try:
        existing_user = db.scalar(
            select(User).where(User.email == email)
        )

        if existing_user:
            if existing_user.role == "admin":
                print("An admin account already exists with this email.")
            else:
                print(
                    "This email already belongs to a non-admin account."
                )
                print(
                    "Use a different email. Existing account was not changed."
                )
            return

        admin = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(password),
            role="admin",
            is_active=True,
        )

        db.add(admin)
        db.commit()
        db.refresh(admin)

        print("\nAdmin account created successfully!")
        print(f"Admin ID: {admin.id}")
        print(f"Admin email: {admin.email}")
        print(f"Admin role: {admin.role}")

    except Exception:
        db.rollback()
        print("\nAdmin creation failed. Check the backend error.")
        raise

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
