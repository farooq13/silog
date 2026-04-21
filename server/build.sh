#!/usr/bin/env bash
set -o errexit

pip install -r requirements.txt

python manage.py collectstatic --no-input

python manage.py migrate


postgresql://pemon_db_6je6_user:s9OPxmKu8I8lMfLOtN5gJeWRuK4WULBR@dpg-d7dcaee7r5hc73d1hdig-a/pemon_db_6je6