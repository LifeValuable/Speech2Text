import time
import pyautogui

# Установи задержку в секундах (например, 5 секунд)
delay = int(3600 * 1.6)

print(f"Скрипт запущен. Enter будет нажат через {delay} секунд...")
time.sleep(delay)
pyautogui.press('enter')
print("Enter нажат!")