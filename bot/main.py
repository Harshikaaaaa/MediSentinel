import os
import asyncio
import httpx
from telegram import Update, ReplyKeyboardMarkup, ReplyKeyboardRemove
from telegram.ext import Application, CommandHandler, MessageHandler, filters, ContextTypes, ConversationHandler
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000")

# States
LANGUAGE, VILLAGE, AGE_GROUP, GENDER, SYMPTOM = range(5)

# Translations and options
LANGUAGES = {
    "English": {
        "welcome": "Welcome to MediSentinel. Please select your village:",
        "villages": {"Palampur": 1, "Bhakra": 2, "Nako": 3},
        "ask_age": "Please select the patient's age group:",
        "age_groups": ["0-5", "6-14", "15-59", "60+"],
        "ask_gender": "Please select the patient's gender:",
        "genders": ["Male", "Female", "Other"],
        "ask_symptom": "Please select the primary symptom:",
        "symptoms": ["Fever", "Cough", "Diarrhea", "Rash"],
        "success": "Report submitted successfully! Thank you.",
        "error": "Sorry, there was an error submitting the report."
    },
    "हिन्दी": {
        "welcome": "मेडीसेंटिनल में आपका स्वागत है। कृपया अपना गाँव चुनें:",
        "villages": {"पालमपुर": 1, "भाखड़ा": 2, "नाको": 3},
        "ask_age": "कृपया मरीज का आयु वर्ग चुनें:",
        "age_groups": ["0-5", "6-14", "15-59", "60+"],
        "ask_gender": "कृपया मरीज का लिंग चुनें:",
        "genders": ["Male", "Female", "Other"],
        "ask_symptom": "कृपया प्राथमिक लक्षण चुनें:",
        "symptoms": ["Fever", "Cough", "Diarrhea", "Rash"],
        "success": "रिपोर्ट सफलतापूर्वक जमा की गई! धन्यवाद।",
        "error": "क्षमा करें, रिपोर्ट जमा करने में त्रुटि हुई।"
    }
    # Note: Tamil and Telugu omitted here for brevity, but same structure
}

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    keyboard = [["English", "हिन्दी"]]
    reply_markup = ReplyKeyboardMarkup(keyboard, one_time_keyboard=True, resize_keyboard=True)
    await update.message.reply_text(
        'Please select your language / कृपया अपनी भाषा चुनें:', 
        reply_markup=reply_markup
    )
    return LANGUAGE

async def language(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    text = update.message.text
    if text not in LANGUAGES:
        await update.message.reply_text("Please select a valid language.")
        return LANGUAGE
    
    context.user_data['lang'] = text
    lang_data = LANGUAGES[text]
    
    keyboard = [[v] for v in lang_data['villages'].keys()]
    reply_markup = ReplyKeyboardMarkup(keyboard, one_time_keyboard=True, resize_keyboard=True)
    await update.message.reply_text(lang_data['welcome'], reply_markup=reply_markup)
    return VILLAGE

async def village(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang_data = LANGUAGES[context.user_data['lang']]
    text = update.message.text
    
    if text not in lang_data['villages']:
        await update.message.reply_text(lang_data['welcome'])
        return VILLAGE
        
    context.user_data['village_id'] = lang_data['villages'][text]
    
    keyboard = [lang_data['age_groups']]
    reply_markup = ReplyKeyboardMarkup(keyboard, one_time_keyboard=True, resize_keyboard=True)
    await update.message.reply_text(lang_data['ask_age'], reply_markup=reply_markup)
    return AGE_GROUP

async def age_group(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang_data = LANGUAGES[context.user_data['lang']]
    text = update.message.text
    
    if text not in lang_data['age_groups']:
        await update.message.reply_text(lang_data['ask_age'])
        return AGE_GROUP
        
    context.user_data['age_group'] = text
    
    keyboard = [lang_data['genders']]
    reply_markup = ReplyKeyboardMarkup(keyboard, one_time_keyboard=True, resize_keyboard=True)
    await update.message.reply_text(lang_data['ask_gender'], reply_markup=reply_markup)
    return GENDER

async def gender(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang_data = LANGUAGES[context.user_data['lang']]
    text = update.message.text
    
    if text not in lang_data['genders']:
        await update.message.reply_text(lang_data['ask_gender'])
        return GENDER
        
    context.user_data['gender'] = text
    
    keyboard = [[s] for s in lang_data['symptoms']]
    reply_markup = ReplyKeyboardMarkup(keyboard, one_time_keyboard=True, resize_keyboard=True)
    await update.message.reply_text(lang_data['ask_symptom'], reply_markup=reply_markup)
    return SYMPTOM

async def symptom(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    lang_data = LANGUAGES[context.user_data['lang']]
    text = update.message.text
    
    if text not in lang_data['symptoms']:
        await update.message.reply_text(lang_data['ask_symptom'])
        return SYMPTOM
        
    # All data collected, send to backend
    payload = {
        "village_id": context.user_data['village_id'],
        "age_group": context.user_data['age_group'],
        "gender": context.user_data['gender'],
        "symptom": text,
        "reported_via": "Telegram"
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(f"{BACKEND_URL}/api/symptoms", json=payload)
            if response.status_code == 200:
                await update.message.reply_text(lang_data['success'], reply_markup=ReplyKeyboardRemove())
            else:
                await update.message.reply_text(lang_data['error'], reply_markup=ReplyKeyboardRemove())
    except Exception as e:
        print(f"API Error: {e}")
        await update.message.reply_text(lang_data['error'], reply_markup=ReplyKeyboardRemove())
        
    return ConversationHandler.END

async def cancel(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    await update.message.reply_text('Cancelled.', reply_markup=ReplyKeyboardRemove())
    return ConversationHandler.END

def main() -> None:
    if not TOKEN:
        print("Warning: TELEGRAM_BOT_TOKEN not found.")
        return

    application = Application.builder().token(TOKEN).build()

    conv_handler = ConversationHandler(
        entry_points=[CommandHandler('start', start)],
        states={
            LANGUAGE: [MessageHandler(filters.TEXT & ~filters.COMMAND, language)],
            VILLAGE: [MessageHandler(filters.TEXT & ~filters.COMMAND, village)],
            AGE_GROUP: [MessageHandler(filters.TEXT & ~filters.COMMAND, age_group)],
            GENDER: [MessageHandler(filters.TEXT & ~filters.COMMAND, gender)],
            SYMPTOM: [MessageHandler(filters.TEXT & ~filters.COMMAND, symptom)],
        },
        fallbacks=[CommandHandler('cancel', cancel)],
    )

    application.add_handler(conv_handler)

    print("Starting MediSentinel Telegram Bot...")
    application.run_polling(allowed_updates=Update.ALL_TYPES)

if __name__ == "__main__":
    main()
