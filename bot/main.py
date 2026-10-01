import os
import asyncio
import httpx
import logging
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, ReplyKeyboardMarkup, KeyboardButton, ReplyKeyboardRemove
from telegram.ext import Application, CommandHandler, MessageHandler, CallbackQueryHandler, filters, ContextTypes, ConversationHandler
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(format='%(asctime)s - %(name)s - %(levelname)s - %(message)s', level=logging.INFO)

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000")

AUTH, LANGUAGE, PINCODE, VILLAGE, AGE_GROUP, GENDER, MAJOR_SYMPTOM, SUB_SYMPTOM, ADD_ANOTHER = range(9)

LANGUAGES = {
    "English": {
        "ask_pincode": "Please enter your 6-digit Indian Pincode:",
        "invalid_pincode": "Invalid pincode. Please try again:",
        "select_village": "Please select your locality/village:",
        "ask_age": "Please select the patient's age group:",
        "ask_gender": "Please select the patient's gender:",
        "ask_major_symptom": "Please select a major symptom:",
        "ask_sub_symptom": "Please provide more details:",
        "ask_add_another": "Do you want to add another symptom?",
        "yes": "Yes",
        "no": "No (Submit)",
        "success": "Report submitted successfully! Thank you.",
        "error": "Sorry, there was an error submitting the report."
    },
    "हिन्दी": {
        "ask_pincode": "कृपया अपना 6 अंकों का भारतीय पिनकोड दर्ज करें:",
        "invalid_pincode": "अमान्य पिनकोड। कृपया पुनः प्रयास करें:",
        "select_village": "कृपया अपना इलाका/गाँव चुनें:",
        "ask_age": "कृपया मरीज का आयु वर्ग चुनें:",
        "ask_gender": "कृपया मरीज का लिंग चुनें:",
        "ask_major_symptom": "कृपया एक मुख्य लक्षण चुनें:",
        "ask_sub_symptom": "कृपया अधिक जानकारी प्रदान करें:",
        "ask_add_another": "क्या आप एक और लक्षण जोड़ना चाहते हैं?",
        "yes": "हाँ",
        "no": "नहीं (जमा करें)",
        "success": "रिपोर्ट सफलतापूर्वक जमा की गई! धन्यवाद।",
        "error": "क्षमा करें, रिपोर्ट जमा करने में त्रुटि हुई।"
    }
}

LANGUAGES["தமிழ்"] = LANGUAGES["English"]
LANGUAGES["తెలుగు"] = LANGUAGES["English"]

AGE_GROUPS = ["0-5", "6-14", "15-59", "60+"]
GENDERS = ["Male", "Female", "Other"]

SYMPTOMS_DICT = {
    "Fever": ["Low Grade", "High Grade", "With Chills"],
    "Cough": ["Dry Cough", "Wet Cough", "With Blood"],
    "Diarrhea": ["Watery", "Bloody", "With Vomiting"],
    "Rash": ["Red Spots", "Itchy", "Blisters"],
    "Headache": ["Mild", "Severe", "Throbbing"],
    "Breathing Difficulty": ["Mild Shortness", "Severe Wheezing", "Painful Breathing"],
    "Fatigue": ["Mild Tiredness", "Extreme Exhaustion"],
    "Nausea": ["Without Vomiting", "With Vomiting"],
    "Muscle Pain": ["Localized", "Full Body Aches"],
    "Sore Throat": ["Mild Pain", "Difficulty Swallowing"],
    "Loss of Taste/Smell": ["Partial", "Complete"],
    "Chest Pain": ["Sharp", "Dull Ache", "Pressure"],
    "Abdominal Pain": ["Upper Abdomen", "Lower Abdomen", "Cramps"]
}


def build_inline_keyboard(options, columns=2):
    keyboard = []
    row = []
    for opt in options:
        row.append(InlineKeyboardButton(opt, callback_data=opt))
        if len(row) == columns:
            keyboard.append(row)
            row = []
    if row:
        keyboard.append(row)
    return InlineKeyboardMarkup(keyboard)


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    context.user_data.clear()
    chat_id = str(update.effective_chat.id)
    
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"{BACKEND_URL}/api/telegram/auth/{chat_id}")
            if resp.status_code == 200 and resp.json().get("authenticated"):
                user = resp.json().get("user")
                if user.get("role") != "ASHA":
                    await update.message.reply_text("This bot is specifically for ASHA Workers to report symptoms. Please use the Web Dashboard for Doctor/Admin functionality.")
                    return ConversationHandler.END
                context.user_data["user"] = user
                return await show_language_options(update, context)
    except Exception as e:
        logging.error(f"Auth check error: {e}")
        
    keyboard = [[KeyboardButton("Share Contact", request_contact=True)]]
    reply_markup = ReplyKeyboardMarkup(keyboard, one_time_keyboard=True, resize_keyboard=True)
    await update.message.reply_text(
        "For security, only registered ASHA workers can use this bot.\n\nPlease click 'Share Contact' below to verify your phone number.",
        reply_markup=reply_markup
    )
    return AUTH

async def contact_handler(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    contact = update.message.contact
    if not contact or contact.user_id != update.message.from_user.id:
        await update.message.reply_text("Security check failed. You can only share your own contact.")
        return AUTH
        
    chat_id = str(update.effective_chat.id)
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(f"{BACKEND_URL}/api/telegram/auth", json={"chat_id": chat_id, "phone_number": contact.phone_number})
            if resp.status_code == 200:
                data = resp.json()
                user = data.get("user")
                if user.get("role") != "ASHA":
                    await update.message.reply_text("Authentication successful, but this bot is specifically for ASHA Workers. Please use the Web Dashboard.", reply_markup=ReplyKeyboardRemove())
                    return ConversationHandler.END
                context.user_data["user"] = user
                await update.message.reply_text("Authentication successful!", reply_markup=ReplyKeyboardRemove())
                return await show_language_options(update, context)
            elif resp.status_code == 403:
                await update.message.reply_text("Your account is currently Pending Approval or Rejected.", reply_markup=ReplyKeyboardRemove())
                return ConversationHandler.END
            else:
                await update.message.reply_text("This phone number is not registered in our system.", reply_markup=ReplyKeyboardRemove())
                return ConversationHandler.END
    except Exception as e:
        logging.error(f"Auth link error: {e}")
        await update.message.reply_text("Server error occurred.", reply_markup=ReplyKeyboardRemove())
        return ConversationHandler.END

async def show_language_options(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    langs = ["English", "हिन्दी", "தமிழ்", "తెలుగు"]
    reply_markup = build_inline_keyboard(langs, columns=2)
    msg = 'Please select your language / कृपया अपनी भाषा चुनें / உங்கள் மொழியைத் தேர்ந்தெடுக்கவும் / దయచేసి మీ భాషను ఎంచుకోండి:'
    if update.message:
        await update.message.reply_text(msg, reply_markup=reply_markup)
    else:
        await update.callback_query.message.reply_text(msg, reply_markup=reply_markup)
    return LANGUAGE


async def language_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    
    lang = query.data
    context.user_data['lang'] = lang
    lang_data = LANGUAGES[lang]
    
    await query.edit_message_text(text=lang_data['ask_pincode'])
    return PINCODE


async def pincode_message(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang_data = LANGUAGES[context.user_data['lang']]
    pincode = update.message.text.strip()
    
    if len(pincode) != 6 or not pincode.isdigit():
        await update.message.reply_text(lang_data['invalid_pincode'])
        return PINCODE
        
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"http://api.zippopotam.us/in/{pincode}", timeout=10.0)
            if resp.status_code == 200:
                data = resp.json()
                places = data.get('places', [])
                if not places:
                    await update.message.reply_text(lang_data['invalid_pincode'])
                    return PINCODE
                    
                context.user_data['places_cache'] = places
                place_names = [p['place name'] for p in places[:10]]
                reply_markup = build_inline_keyboard(place_names, columns=1)
                await update.message.reply_text(lang_data['select_village'], reply_markup=reply_markup)
                return VILLAGE
            else:
                await update.message.reply_text(lang_data['invalid_pincode'])
                return PINCODE
    except Exception as e:
        logging.error(f"Pincode API Error: {e}")
        await update.message.reply_text(lang_data['invalid_pincode'])
        return PINCODE


async def village_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    
    selected_place_name = query.data
    places = context.user_data.get('places_cache', [])
    
    selected_place = next((p for p in places if p['place name'] == selected_place_name), None)
    if selected_place:
        context.user_data['village_info'] = {
            "name": selected_place['place name'],
            "state": selected_place['state'],
            "latitude": float(selected_place['latitude']) if selected_place.get('latitude') else 0.0,
            "longitude": float(selected_place['longitude']) if selected_place.get('longitude') else 0.0
        }
        
    lang_data = LANGUAGES[context.user_data['lang']]
    reply_markup = build_inline_keyboard(AGE_GROUPS, columns=2)
    await query.edit_message_text(text=lang_data['ask_age'], reply_markup=reply_markup)
    return AGE_GROUP


async def age_group_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    
    context.user_data['age_group'] = query.data
    lang_data = LANGUAGES[context.user_data['lang']]
    
    reply_markup = build_inline_keyboard(GENDERS, columns=2)
    await query.edit_message_text(text=lang_data['ask_gender'], reply_markup=reply_markup)
    return GENDER


async def gender_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    
    context.user_data['gender'] = query.data
    lang_data = LANGUAGES[context.user_data['lang']]
    
    major_symptoms = list(SYMPTOMS_DICT.keys())
    reply_markup = build_inline_keyboard(major_symptoms, columns=2)
    await query.edit_message_text(text=lang_data['ask_major_symptom'], reply_markup=reply_markup)
    return MAJOR_SYMPTOM


async def major_symptom_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    
    major_symptom = query.data
    context.user_data['major_symptom'] = major_symptom
    lang_data = LANGUAGES[context.user_data['lang']]
    
    sub_symptoms = SYMPTOMS_DICT.get(major_symptom, ["General"])
    reply_markup = build_inline_keyboard(sub_symptoms, columns=2)
    await query.edit_message_text(text=lang_data['ask_sub_symptom'], reply_markup=reply_markup)
    return SUB_SYMPTOM


async def sub_symptom_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    
    sub_symptom = query.data
    major_symptom = context.user_data['major_symptom']
    combined_symptom = f"{major_symptom} - {sub_symptom}"
    
    if 'symptoms' not in context.user_data:
        context.user_data['symptoms'] = []
    context.user_data['symptoms'].append(combined_symptom)
    
    lang_data = LANGUAGES[context.user_data['lang']]
    
    reply_markup = build_inline_keyboard([lang_data['yes'], lang_data['no']], columns=2)
    await query.edit_message_text(text=lang_data['ask_add_another'], reply_markup=reply_markup)
    return ADD_ANOTHER


async def add_another_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    
    lang_data = LANGUAGES[context.user_data['lang']]
    selection = query.data
    
    if selection == lang_data['yes']:
        major_symptoms = list(SYMPTOMS_DICT.keys())
        reply_markup = build_inline_keyboard(major_symptoms, columns=2)
        await query.edit_message_text(text=lang_data['ask_major_symptom'], reply_markup=reply_markup)
        return MAJOR_SYMPTOM
        
    all_symptoms = ", ".join(context.user_data['symptoms'])
    payload = {
        "village_info": context.user_data.get('village_info'),
        "age_group": context.user_data['age_group'],
        "gender": context.user_data['gender'],
        "symptom": all_symptoms,
        "reported_via": "Telegram",
        "reporter_id": context.user_data.get("user", {}).get("id")
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(f"{BACKEND_URL}/api/symptoms", json=payload)
            if response.status_code == 200:
                await query.edit_message_text(text=lang_data['success'])
            else:
                logging.error(f"Backend error: {response.text}")
                await query.edit_message_text(text=lang_data['error'])
    except Exception as e:
        logging.error(f"API Error: {e}")
        await query.edit_message_text(text=lang_data['error'])
        
    return ConversationHandler.END


async def cancel(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    if update.message:
        await update.message.reply_text('Cancelled.')
    elif update.callback_query:
        await update.callback_query.answer()
        await update.callback_query.edit_message_text('Cancelled.')
    return ConversationHandler.END


def main() -> None:
    if not TOKEN:
        print("Warning: TELEGRAM_BOT_TOKEN not found.")
        return

    application = Application.builder().token(TOKEN).build()

    conv_handler = ConversationHandler(
        entry_points=[CommandHandler('start', start)],
        states={
            AUTH: [MessageHandler(filters.CONTACT, contact_handler)],
            LANGUAGE: [CallbackQueryHandler(language_callback)],
            PINCODE: [MessageHandler(filters.TEXT & ~filters.COMMAND, pincode_message)],
            VILLAGE: [CallbackQueryHandler(village_callback)],
            AGE_GROUP: [CallbackQueryHandler(age_group_callback)],
            GENDER: [CallbackQueryHandler(gender_callback)],
            MAJOR_SYMPTOM: [CallbackQueryHandler(major_symptom_callback)],
            SUB_SYMPTOM: [CallbackQueryHandler(sub_symptom_callback)],
            ADD_ANOTHER: [CallbackQueryHandler(add_another_callback)],
        },
        fallbacks=[CommandHandler('cancel', cancel)],
    )

    application.add_handler(conv_handler)

    print("Starting MediSentinel Telegram Bot...")
    application.run_polling(allowed_updates=Update.ALL_TYPES)

if __name__ == "__main__":
    main()

# Updated by Harshika
