import os
from supabase import create_client
from dotenv import load_dotenv

load_dotenv('.env')
url = os.environ.get('SUPABASE_URL')
key = os.environ.get('SUPABASE_KEY')
supabase = create_client(url, key)

user_id = "cb8c4a35-4277-48f2-826d-934fad830d05"

try:
    user_data = supabase.table("users").select("full_name").eq("id", user_id).execute()
    if user_data.data:
        old_name = user_data.data[0]["full_name"]
        new_name = f"{old_name}-deleted"
        print("updating...")
        res = supabase.table("users").update({"full_name": new_name, "status": "deleted"}).eq("id", user_id).execute()
        print(res)
    try:
        print("deleting auth...")
        supabase.auth.admin.delete_user(user_id)
    except Exception as e:
        print("Auth delete error:", e)
except Exception as e:
    print("Error:", type(e), e)
