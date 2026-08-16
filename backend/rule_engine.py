from datetime import datetime, timedelta
from typing import Dict
from supabase import Client

def check_for_outbreak(supabase: Client, village_id: int, symptom: str) -> Dict:
    """
    Rule: >=5 same-symptom cases in one village within 7 days -> alert fired in <48h.
    """
    try:
        # 1. Calculate the date 7 days ago
        seven_days_ago = (datetime.utcnow() - timedelta(days=7)).isoformat()
        
        # 2. Query reports for the same village and symptom in the last 7 days
        reports = supabase.table("symptom_reports").select("id").eq("village_id", village_id).eq("symptom", symptom).gte("created_at", seven_days_ago).execute()
        
        case_count = len(reports.data)
        
        if case_count >= 5:
            # 3. Check if an active alert already exists
            existing_alerts = supabase.table("alerts").select("id", "case_count").eq("village_id", village_id).eq("symptom", symptom).eq("status", "Active").execute()
            
            if len(existing_alerts.data) > 0:
                # Update existing alert count
                alert_id = existing_alerts.data[0]['id']
                supabase.table("alerts").update({"case_count": case_count}).eq("id", alert_id).execute()
                return {"status": "alert_updated", "case_count": case_count}
            else:
                # Create new alert
                supabase.table("alerts").insert({
                    "village_id": village_id,
                    "symptom": symptom,
                    "case_count": case_count,
                    "status": "Active"
                }).execute()
                return {"status": "alert_triggered", "case_count": case_count}
                
        return {"status": "safe", "case_count": case_count}
    except Exception as e:
        print(f"Error checking outbreak rules: {e}")
        return {"status": "error", "error": str(e)}

# Updated by Harshika
