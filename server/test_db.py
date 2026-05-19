import os
import dj_database_url
d = dj_database_url.config(default=os.environ.get('DATABASE_URL'), conn_max_age=600, ssl_require=True)
print("Result:", d)
