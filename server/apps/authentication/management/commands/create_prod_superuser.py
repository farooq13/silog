from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
import os


class Command(BaseCommand):
    help = 'Create production superuser from environment variables'

    def handle(self, *args, **kwargs):
        User = get_user_model()

        email = os.environ.get('DJANGO_SUPERUSER_EMAIL')
        password = os.environ.get('DJANGO_SUPERUSER_PASSWORD')
        first_name = os.environ.get('DJANGO_SUPERUSER_FIRSTNAME', 'Admin')
        last_name = os.environ.get('DJANGO_SUPERUSER_LASTNAME', 'User')

        if not email or not password:
            self.stdout.write(self.style.ERROR(
                'DJANGO_SUPERUSER_EMAIL and DJANGO_SUPERUSER_PASSWORD '
                'environment variables are required'
            ))
            return

        if User.objects.filter(email=email).exists():
            self.stdout.write(self.style.WARNING(
                f'Superuser {email} already exists — skipping'
            ))
            return

        User.objects.create_superuser(
            email=email,
            password=password,
            first_name=first_name,
            last_name=last_name,
            role='supervisor',
        )
        self.stdout.write(self.style.SUCCESS(
            f'Superuser {email} created successfully'
        ))