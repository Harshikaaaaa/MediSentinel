import os
import asyncio
import httpx
import logging
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, CommandHandler, MessageHandler, CallbackQueryHandler, filters, ContextTypes, ConversationHandler
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(format='%(asctime)s - %(name)s - %(levelname)s - %(message)s', level=logging.INFO)

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000")

# States
LANGUAGE, PINCODE, VILLAGE, AGE_GROUP, GENDER, MAJOR_SYMPTOM, SUB_SYMPTOM, ADD_ANOTHER = range(8)

# Translations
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

# Fallback for Tamil and Telugu to use English text since we only have translations for Hindi right now
LANGUAGES["தமிழ்"] = LANGUAGES["English"]
LANGUAGES["తెలుగు"] = LANGUAGES["English"]

AGE_GROUPS = ["0-5", "6-14", "15-59", "60+"]
GENDERS = ["Male", "Female", "Other"]

# 13 Major Symptoms and their Sub-symptoms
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
    # Clear previous report data
    context.user_data.clear()
    
    langs = ["English", "हिन्दी", "தமிழ்", "తెలుగు"]
    reply_markup = build_inline_keyboard(langs, columns=2)
    await update.message.reply_text(
        'Please select your language / कृपया अपनी भाषा चुनें / உங்கள் மொழியைத் தேர்ந்தெடுக்கவும் / దయచేసి మీ భాషను ఎంచుకోండి:',
        reply_markup=reply_markup
    )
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
        
    # Fetch localities from zippopotam.us
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"http://api.zippopotam.us/in/{pincode}", timeout=10.0)
            if resp.status_code == 200:
                data = resp.json()
                places = data.get('places', [])
                if not places:
                    await update.message.reply_text(lang_data['invalid_pincode'])
                    return PINCODE
                    
                # Store full data to be used in village callback
                context.user_data['places_cache'] = places
                
                # Create buttons for up to 10 places (Telegram limits button payload, just use place name)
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
        # Store village info for backend insertion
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
        
    # If "No", submit report
    all_symptoms = ", ".join(context.user_data['symptoms'])
    payload = {
        "village_info": context.user_data.get('village_info'),
        "age_group": context.user_data['age_group'],
        "gender": context.user_data['gender'],
        "symptom": all_symptoms,
        "reported_via": "Telegram"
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
