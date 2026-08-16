import os
import asyncio
from telegram import Update, ReplyKeyboardMarkup
from telegram.ext import Application, CommandHandler, MessageHandler, filters, ContextTypes
from dotenv import load_dotenv
import httpx

load_dotenv()

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000")

# Basic mocked i18n for bot
LANGUAGES = {
    "English": {
        "welcome": "Welcome to MediSentinel. Please select your village:",
        "villages": ["Palampur", "Bhakra", "Nako"]
    },
    "हिन्दी": {
        "welcome": "मेडीसेंटिनल में आपका स्वागत है। कृपया अपना गाँव चुनें:",
        "villages": ["पालमपुर", "भाखड़ा", "नाको"]
    },
    "தமிழ்": {
        "welcome": "மெடிசென்டினலுக்கு வரவேற்கிறோம். உங்கள் கிராமத்தைத் தேர்ந்தெடுக்கவும்:",
        "villages": ["பாலம்பூர்", "பக்ரா", "நாகோ"]
    },
    "తెలుగు": {
        "welcome": "మెడిసెంటినెల్ కు స్వాగతం. దయచేసి మీ గ్రామాన్ని ఎంచుకోండి:",
        "villages": ["పాలంపూర్", "భక్రా", "నాకో"]
    }
}

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Send a message when the command /start is issued."""
    keyboard = [
        ["English", "हिन्दी"],
        ["தமிழ்", "తెలుగు"]
    ]
    reply_markup = ReplyKeyboardMarkup(keyboard, one_time_keyboard=True, resize_keyboard=True)
    await update.message.reply_text('Please select your language / कृपया अपनी भाषा चुनें / உங்கள் மொழியைத் தேர்ந்தெடுக்கவும் / దయచేసి మీ భాషను ఎంచుకోండి:', reply_markup=reply_markup)


async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    text = update.message.text
    
    if text in LANGUAGES.keys():
        context.user_data['lang'] = text
        lang = LANGUAGES[text]
        
        keyboard = [[v] for v in lang['villages']]
        reply_markup = ReplyKeyboardMarkup(keyboard, one_time_keyboard=True, resize_keyboard=True)
        await update.message.reply_text(lang['welcome'], reply_markup=reply_markup)
    
    # TODO: Add full conversation flow for symptom reporting
    elif context.user_data.get('lang'):
        await update.message.reply_text("Flow to be completed. Symptom recorded.")
    else:
        await update.message.reply_text("Please send /start to begin.")


def main() -> None:
    """Start the bot."""
    if not TOKEN:
        print("Warning: TELEGRAM_BOT_TOKEN not found.")
        return

    application = Application.builder().token(TOKEN).build()

    application.add_handler(CommandHandler("start", start))
    application.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_message))

    print("Starting MediSentinel Telegram Bot...")
    application.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()
