import os
from supabase import create_client
from dotenv import load_dotenv

load_dotenv('.env')
url = os.environ.get('SUPABASE_URL')
key = os.environ.get('SUPABASE_KEY')
supabase = create_client(url, key)

users = supabase.table("users").select("*").execute().data

for u in users:
    if u.get('phone_number'):
        phone = u['phone_number']
        clean_phone = "".join(filter(str.isdigit, phone))
        if len(clean_phone) > 10: clean_phone = clean_phone[-10:]
        if not clean_phone:
            continue
            
        phantom_email = f"{clean_phone}@medisentinel.in"
        password = u.get('password')
        if not password:
            continue
            
        old_id = u['id']
        
        try:
            auth_res = supabase.auth.admin.create_user({
                "email": phantom_email,
                "password": password,
                "email_confirm": True
            })
            new_id = auth_res.user.id
            
            print(f"Migrating {u['full_name']} from {old_id} to {new_id} ({phantom_email})")
            
            new_user_data = dict(u)
            new_user_data['id'] = new_id
            
            supabase.table("users").insert(new_user_data).execute()
            supabase.table("symptom_reports").update({"reporter_id": new_id}).eq("reporter_id", old_id).execute()
            supabase.table("users").delete().eq("id", old_id).execute()
            
            print(f"Successfully migrated {u['full_name']}")
            
        except Exception as e:
            print(f"Skipped {u['full_name']}: {e}")
