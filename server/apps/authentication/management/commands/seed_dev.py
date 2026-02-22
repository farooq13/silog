"""
Management command to seed the development database with sample data.
Run: python manage.py seed_dev
"""

from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import date, timedelta
import random


class Command(BaseCommand):
    help = "Seeds the development database with sample students, supervisors, and logbook entries."

    def handle(self, *args, **options):
        from django.contrib.auth import get_user_model
        from apps.authentication.models import SupervisorAssignment
        from apps.logbook.models import LogbookEntry, SkillTag

        User = get_user_model()

        self.stdout.write("Seeding development database...")

        # ── Supervisor ──
        supervisor, _ = User.objects.get_or_create(
            email="supervisor@silog.dev",
            defaults={
                "first_name": "Dr. Amina",
                "last_name": "Muhammad",
                "role": "supervisor",
                "institution": "Gombe State University",
                "department": "Computer Science",
                "staff_id": "CS/STAFF/001",
                "is_active": True,
            },
        )
        supervisor.set_password("SilogDev123!")
        supervisor.save()
        self.stdout.write(f"  ✓ Supervisor: {supervisor.email}")

        # ── Student ──
        start_date = date.today() - timedelta(days=90)
        end_date   = date.today() + timedelta(days=90)

        student, _ = User.objects.get_or_create(
            email="student@silog.dev",
            defaults={
                "first_name": "Ahmad",
                "last_name": "Bashir",
                "role": "student",
                "institution": "Gombe State University",
                "department": "Computer Science",
                "matric_number": "UG22/SCCS/1001",
                "siwes_start_date": start_date,
                "siwes_end_date": end_date,
                "is_active": True,
            },
        )
        student.set_password("SilogDev123!")
        student.save()
        self.stdout.write(f"  ✓ Student: {student.email}")

        # ── Assignment ──
        SupervisorAssignment.objects.get_or_create(
            student=student,
            supervisor_type="academic",
            defaults={"supervisor": supervisor},
        )

        # ── Sample logbook entries ──
        ENTRY_TEMPLATES = [
            {
                "title": "Introduction to Django REST Framework",
                "description": "Started learning Django REST Framework for building API endpoints. Completed the official tutorial and built a simple CRUD API for a task management application. Understood the concepts of serializers, viewsets, and routers. Key takeaway: DRF's generic views dramatically reduce boilerplate code.",
                "hours": 8.0,
                "skills": [
                    {"skill_name": "Django", "category": "language_framework", "proficiency": "beginner"},
                    {"skill_name": "REST API", "category": "technical", "proficiency": "beginner"},
                    {"skill_name": "Python", "category": "language_framework", "proficiency": "intermediate"},
                ],
            },
            {
                "title": "Database Design & PostgreSQL Setup",
                "description": "Worked on designing the database schema for the company's inventory management system. Created ER diagrams, defined relationships between entities, and set up PostgreSQL locally. Learned about database normalization (1NF, 2NF, 3NF) and applied these principles to our schema design.",
                "hours": 7.5,
                "skills": [
                    {"skill_name": "PostgreSQL", "category": "tool", "proficiency": "beginner"},
                    {"skill_name": "Database Design", "category": "technical", "proficiency": "beginner"},
                    {"skill_name": "SQL", "category": "language_framework", "proficiency": "intermediate"},
                ],
            },
            {
                "title": "React Component Architecture",
                "description": "Built reusable React components for the frontend dashboard. Learned about component composition, props drilling, and when to use context vs props. Implemented a custom hook for fetching data with proper loading and error states.",
                "hours": 8.5,
                "skills": [
                    {"skill_name": "React", "category": "language_framework", "proficiency": "intermediate"},
                    {"skill_name": "JavaScript", "category": "language_framework", "proficiency": "intermediate"},
                    {"skill_name": "CSS", "category": "technical", "proficiency": "intermediate"},
                ],
            },
            {
                "title": "Git Workflow & Code Review",
                "description": "Participated in the team's code review process. Learned the company's Git branching strategy (Gitflow). Submitted my first pull request and received detailed feedback from the senior developer. Resolved merge conflicts and learned the importance of descriptive commit messages.",
                "hours": 6.0,
                "skills": [
                    {"skill_name": "Git", "category": "tool", "proficiency": "intermediate"},
                    {"skill_name": "Code Review", "category": "soft_skill", "proficiency": "beginner"},
                    {"skill_name": "Communication", "category": "soft_skill", "proficiency": "beginner"},
                ],
            },
            {
                "title": "JWT Authentication Implementation",
                "description": "Implemented JWT-based authentication for the API. Handled token generation, refresh token rotation, and token blacklisting on logout. Also added role-based access control to protect certain endpoints. Used djangorestframework-simplejwt library.",
                "hours": 9.0,
                "skills": [
                    {"skill_name": "JWT", "category": "technical", "proficiency": "intermediate"},
                    {"skill_name": "Security", "category": "technical", "proficiency": "beginner"},
                    {"skill_name": "Django", "category": "language_framework", "proficiency": "intermediate"},
                ],
            },
            {
                "title": "Tailwind CSS & Responsive Design",
                "description": "Refactored the frontend styles using Tailwind CSS. Learned the utility-first approach to styling and built fully responsive layouts for mobile, tablet, and desktop. Implemented a dark mode toggle using CSS custom properties and localStorage.",
                "hours": 7.0,
                "skills": [
                    {"skill_name": "Tailwind CSS", "category": "tool", "proficiency": "intermediate"},
                    {"skill_name": "Responsive Design", "category": "technical", "proficiency": "intermediate"},
                    {"skill_name": "CSS", "category": "technical", "proficiency": "advanced"},
                ],
            },
            {
                "title": "Docker & Containerisation Basics",
                "description": "Set up Docker for local development to ensure consistent environments across the team. Wrote a Dockerfile for the Django backend and a docker-compose.yml that includes PostgreSQL and Redis services. Understood the difference between images and containers.",
                "hours": 6.5,
                "skills": [
                    {"skill_name": "Docker", "category": "tool", "proficiency": "beginner"},
                    {"skill_name": "DevOps", "category": "technical", "proficiency": "beginner"},
                    {"skill_name": "Linux", "category": "tool", "proficiency": "beginner"},
                ],
            },
            {
                "title": "Team Stand-up & Sprint Planning",
                "description": "Participated in the first sprint planning of the month. Learned how the team uses Jira for project management and how user stories are written and estimated. Gave my first stand-up update and learned to communicate blockers clearly. Assigned two tickets from the backlog.",
                "hours": 5.0,
                "skills": [
                    {"skill_name": "Agile/Scrum", "category": "soft_skill", "proficiency": "beginner"},
                    {"skill_name": "Jira", "category": "tool", "proficiency": "beginner"},
                    {"skill_name": "Communication", "category": "soft_skill", "proficiency": "intermediate"},
                ],
            },
        ]

        created_count = 0
        for i, template in enumerate(ENTRY_TEMPLATES * 4):  # Repeat to get 30+ entries
            entry_date = start_date + timedelta(days=i * 2)
            if entry_date > date.today():
                break
            entry, created = LogbookEntry.objects.get_or_create(
                student=student,
                entry_date=entry_date,
                defaults={
                    "title": template["title"],
                    "description": template["description"],
                    "hours": template["hours"],
                    "status": random.choice(["published", "published", "approved", "draft"]),
                },
            )
            if created:
                for skill_data in template["skills"]:
                    SkillTag.objects.create(entry=entry, **skill_data)
                created_count += 1

        self.stdout.write(f"  ✓ Created {created_count} logbook entries")

        self.stdout.write(self.style.SUCCESS("\n Database seeded successfully!\n"))
        self.stdout.write("  Credentials:")
        self.stdout.write("  ┌─────────────────────────────────────────────────────┐")
        self.stdout.write("  │  Student    student@silog.dev    / SilogDev123!      │")
        self.stdout.write("  │  Supervisor supervisor@silog.dev / SilogDev123!      │")
        self.stdout.write("  └─────────────────────────────────────────────────────┘")
