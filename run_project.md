# How to Run MediSentinel (Simple Guide)

Hi there! If you want to see the project running on your own laptop, just follow these simple steps. You don't need to know how to code to do this!

## Step 1: Install Docker
We use a tool called **Docker** to run the app. Docker bundles everything the app needs into a neat little package so you don't have to install any complicated programming languages.

1. Go to this link: [Download Docker Desktop](https://www.docker.com/products/docker-desktop/)
2. Download the version for Windows/Mac depending on your computer.
3. Install it (just keep clicking Next) and open it up. Keep it running in the background.

## Step 2: Get the Project Folder
If you haven't already, download the project folder (`MediSentinel`) onto your computer and open it.

## Step 3: Start the App!
1. Open your computer's Terminal (or Command Prompt / PowerShell on Windows).
2. Navigate to the `MediSentinel` folder where you saved it. For example:
   ```bash
   cd Downloads\MediSentinel
   ```
3. Type this exact command and press Enter:
   ```bash
   docker-compose up -d
   ```

*(Note: The first time you run this, it might take a few minutes to download everything. Just wait until it says "Started" for all the containers).* 

## Step 4: View the App
Once Step 3 finishes, you're done! 

- To see the **Website / Dashboard**, open your web browser and go to: http://localhost:3000
- To test the **Telegram Bot**, open Telegram and message the bot we created for the project.
