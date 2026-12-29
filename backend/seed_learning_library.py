
from sqlalchemy import select

from app.core.database import SessionLocal
from app.models import LearningCategory, LearningLesson


CATEGORIES = [
    {
        "name": "Daily routines",
        "slug": "daily-routines",
        "description": "Lessons about everyday routines, planning, and transitions.",
        "sort_order": 1,
    },
    {
        "name": "Sensory awareness",
        "slug": "sensory-awareness",
        "description": "Lessons about sensory experiences and personal comfort.",
        "sort_order": 2,
    },
    {
        "name": "Communication",
        "slug": "communication",
        "description": "Lessons exploring different communication preferences and choices.",
        "sort_order": 3,
    },
    {
        "name": "Personal boundaries",
        "slug": "personal-boundaries",
        "description": "Lessons about personal space, privacy, and boundaries.",
        "sort_order": 4,
    },
]


LESSONS = [
    {
        "slug": "morning-routine",
        "title": "Building a morning routine",
        "category_slug": "daily-routines",
        "duration_minutes": 4,
        "color": "#d8c9ff",
        "summary": "Explore ways to make mornings more predictable and comfortable.",
        "sections": [
            {
                "heading": "Start with small steps",
                "body": "A routine can be a short list of activities, such as getting dressed, eating breakfast, and preparing your bag. You can choose an order that works for you.",
            },
            {
                "heading": "Make it visible",
                "body": "Pictures, written lists, a calendar, or objects placed in order can help you remember what comes next.",
            },
            {
                "heading": "Plans can change",
                "body": "Some days are different. It is okay to pause, ask for help, or adjust your routine when something unexpected happens.",
            },
        ],
        "activity": "Choose one activity you want to remember tomorrow. You could write it down, draw a picture, or ask someone you trust to help.",
        "sort_order": 1,
    },
    {
        "slug": "sensory-spaces",
        "title": "Understanding sensory spaces",
        "category_slug": "sensory-awareness",
        "duration_minutes": 5,
        "color": "#c6eee0",
        "summary": "Notice how sounds, lights, textures, and busy spaces affect your comfort.",
        "sections": [
            {
                "heading": "Notice your surroundings",
                "body": "Bright lights, strong smells, unexpected sounds, or crowded rooms may feel comfortable for one person and overwhelming for another.",
            },
            {
                "heading": "Explore your options",
                "body": "When possible, you might try a quieter space, softer lighting, headphones, a familiar object, or a short break.",
            },
            {
                "heading": "Your comfort matters",
                "body": "You do not have to tolerate discomfort to prove anything. Ask for an adjustment or support when you need it.",
            },
        ],
        "activity": "Think about one place where you feel comfortable. What helps: lighting, noise level, space, familiar objects, or something else?",
        "sort_order": 2,
    },
    {
        "slug": "asking-for-help",
        "title": "Asking for help your way",
        "category_slug": "communication",
        "duration_minutes": 3,
        "color": "#ffe1c9",
        "summary": "Explore different ways to communicate a need, question, or request.",
        "sections": [
            {
                "heading": "Communication takes many forms",
                "body": "You might speak, write, point, use pictures, type a message, or use an augmentative and alternative communication (AAC) tool.",
            },
            {
                "heading": "Try a simple message",
                "body": 'You could communicate messages such as "Please help me", "I need a break", or "Can you explain that again?" in whichever way works for you.',
            },
            {
                "heading": "You deserve time",
                "body": "You can take time to respond. Other people can help by waiting, offering choices, and listening to your preferred communication method.",
            },
        ],
        "activity": "Choose a phrase you might want to use. Write it, save it on your phone, draw it, or practise it with someone you trust.",
        "sort_order": 3,
    },
    {
        "slug": "personal-boundaries",
        "title": "Personal space and boundaries",
        "category_slug": "personal-boundaries",
        "duration_minutes": 4,
        "color": "#f7d2e7",
        "summary": "Learn that everyone has preferences about touch, space, and privacy.",
        "sections": [
            {
                "heading": "People have different preferences",
                "body": "Some people enjoy hugs; others prefer a wave, a verbal greeting, or no physical contact. There is no single greeting that everyone must prefer.",
            },
            {
                "heading": "You can express a boundary",
                "body": 'You can say or communicate "Please do not touch me", "I need more space", or "I would prefer a wave".',
            },
            {
                "heading": "Respect goes both ways",
                "body": "Your boundaries matter, and other people can have boundaries too. When you are unsure about touch, asking first can help.",
            },
        ],
        "activity": "Think of one way you prefer people to greet you. You can choose to share that preference with someone you trust.",
        "sort_order": 4,
    },
    {
        "slug": "everyday-transitions",
        "title": "Preparing for a change of plans",
        "category_slug": "daily-routines",
        "duration_minutes": 4,
        "color": "#d6e8ff",
        "summary": "Explore gentle strategies for transitions and unexpected changes.",
        "sections": [
            {
                "heading": "A little warning can help",
                "body": "When possible, a reminder, countdown, visual schedule, or explanation of what happens next can make a transition easier.",
            },
            {
                "heading": "Keep something familiar",
                "body": "A favourite object, a written plan, or knowing where you can take a break may provide useful reassurance.",
            },
            {
                "heading": "Ask for clarity",
                "body": "You can ask what is changing, what is staying the same, and whether you can have more time.",
            },
        ],
        "activity": "Think of a transition that can be difficult. Pick one support you would like to try next time.",
        "sort_order": 5,
    },
    {
        "slug": "conversation-choices",
        "title": "Different ways to join a conversation",
        "category_slug": "communication",
        "duration_minutes": 5,
        "color": "#e5dcff",
        "summary": "Explore options for participating in conversations without pressure to perform.",
        "sections": [
            {
                "heading": "There is no one right style",
                "body": "People communicate with different amounts of eye contact, pauses, gestures, words, and movement. These differences do not determine how much someone cares.",
            },
            {
                "heading": "Try a comfortable option",
                "body": "Depending on the situation, you might ask a question, share an interest, write a message, or listen without speaking for a while.",
            },
            {
                "heading": "Make room for differences",
                "body": "Conversations work better when people respect processing time, communication preferences, and the choice not to participate.",
            },
        ],
        "activity": "Choose one comfortable way you might participate in a conversation. You can also decide that listening is enough for now.",
        "sort_order": 6,
    },
]


def seed_learning_library():
    db = SessionLocal()

    try:
        category_ids = {}

        # Insert or update categories.
        for category_data in CATEGORIES:
            category = db.scalar(
                select(LearningCategory).where(
                    LearningCategory.slug == category_data["slug"]
                )
            )

            if category is None:
                category = LearningCategory(**category_data)
                db.add(category)
            else:
                for key, value in category_data.items():
                    setattr(category, key, value)

            category.is_active = True
            db.flush()
            category_ids[category_data["slug"]] = category.id

        # Insert or update lessons.
        for lesson_data in LESSONS:
            lesson_values = lesson_data.copy()
            category_slug = lesson_values.pop("category_slug")
            lesson_values["category_id"] = category_ids[category_slug]

            lesson = db.scalar(
                select(LearningLesson).where(
                    LearningLesson.slug == lesson_values["slug"]
                )
            )

            if lesson is None:
                lesson = LearningLesson(**lesson_values)
                db.add(lesson)
            else:
                for key, value in lesson_values.items():
                    setattr(lesson, key, value)

            lesson.is_published = True

        db.commit()

        category_count = db.scalar(
            select(LearningCategory).where(
                LearningCategory.is_active.is_(True)
            ).count()
        ) if False else len(CATEGORIES)

        lesson_count = len(LESSONS)

        print("\nLearning Library seeded successfully!")
        print(f"Categories processed: {category_count}")
        print(f"Lessons processed: {lesson_count}")

        print("\nCategories:")
        for category in db.scalars(
            select(LearningCategory)
            .where(LearningCategory.is_active.is_(True))
            .order_by(LearningCategory.sort_order)
        ):
            print(f"  - {category.name} ({category.slug})")

        print("\nLessons:")
        for lesson in db.scalars(
            select(LearningLesson)
            .where(LearningLesson.is_published.is_(True))
            .order_by(LearningLesson.sort_order)
        ):
            print(f"  - {lesson.title} ({lesson.duration_minutes} min)")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_learning_library()
