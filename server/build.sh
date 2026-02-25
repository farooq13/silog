set -o errorexit

pip install -r requirements.txt

python manage.py collectstatic --no-input

python manage.py migrate


# if [[$CREATE_SUPERUSER]];
# then 
#   python manage.py createsuperuser --no-input
# fi

# Create superuser from environment variables
python manage.py shell << 'EOF'
from django.contrib.auth import get_user_model
User = get_user_model()
if not User.objects.filter(email='farukidris19gmail.com').exists():
    User.objects.create_superuser(
        email='farukidris19gmail.com',
        password='Fr5032id#',
        first_name='Faruk',
        last_name='Idris',
        role='supervisor'
    )
    print('Superuser created')
else:
    print('Superuser already exists')
EOF