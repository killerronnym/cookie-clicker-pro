import subprocess
import sys
import threading
import os
import signal
import time

def prefix_output(process, prefix):
    """Liest den Output (stdout) eines Prozesses zeilenweise und fügt einen Präfix hinzu."""
    try:
        for line in iter(process.stdout.readline, ''):
            if line:
                print(f"{prefix} {line.strip()}", flush=True)
    except Exception as e:
        print(f"Fehler beim Lesen des Outputs für {prefix}: {e}")

def prefix_error(process, prefix):
    """Liest die Fehlermeldungen (stderr) eines Prozesses zeilenweise und fügt einen Präfix hinzu."""
    try:
        for line in iter(process.stderr.readline, ''):
            if line:
                print(f"{prefix} [ERROR] {line.strip()}", flush=True, file=sys.stderr)
    except Exception as e:
        print(f"Fehler beim Lesen der Errors für {prefix}: {e}", file=sys.stderr)

def main():
    print("=== SYNOLOGY UNIFIED STARTUP SCRIPT ===", flush=True)
    base_dir = os.path.dirname(os.path.abspath(__file__))
    
    # 1. Pfade zu den Skripten
    notifier_script = os.path.join(base_dir, "notifier.py")
    broadcast_script = os.path.join(base_dir, "broadcast_app.py")

    # 2. Prüfen, ob die Dateien existieren
    if not os.path.exists(notifier_script):
        print(f"[ERROR] {notifier_script} wurde nicht gefunden!", file=sys.stderr)
        sys.exit(1)
    if not os.path.exists(broadcast_script):
        print(f"[ERROR] {broadcast_script} wurde nicht gefunden!", file=sys.stderr)
        sys.exit(1)

    print("Starte [notifier.py] und [broadcast_app.py] parallel...", flush=True)

    # 3. Prozesse starten (mit unbuffered output flag -u)
    # Verwende dieselbe Python-Executable, die auch dieses Skript ausführt
    python_exec = sys.executable

    p_bot = subprocess.Popen(
        [python_exec, "-u", notifier_script],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1
    )

    p_web = subprocess.Popen(
        [python_exec, "-u", broadcast_script],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1
    )

    # 4. Threads starten, um Ausgaben zu verarbeiten, ohne zu blockieren
    threads = [
        threading.Thread(target=prefix_output, args=(p_bot, "[BOT]"), daemon=True),
        threading.Thread(target=prefix_error, args=(p_bot, "[BOT]"), daemon=True),
        threading.Thread(target=prefix_output, args=(p_web, "[WEB]"), daemon=True),
        threading.Thread(target=prefix_error, args=(p_web, "[WEB]"), daemon=True),
    ]

    for t in threads:
        t.start()

    # Graceful Shutdown Handling (z.B. wenn Synology den Task beendet)
    def signal_handler(sig, frame):
        print('\n[SYSTEM] Beende Prozesse...', flush=True)
        try:
            p_bot.terminate()
            p_web.terminate()
        except:
            pass
        sys.exit(0)

    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    # 5. Prozesse am Leben erhalten und überwachen
    try:
        while True:
            # Wenn einer der Prozesse abstürzt, das Hauptskript beenden,
            # damit Synology / Docker / Task Scheduler es bemerkt und einen Neustart erzwingt.
            if p_bot.poll() is not None:
                print(f"[SYSTEM] [BOT] Prozess ist abgestürzt (Exit Code: {p_bot.returncode}). Beende System...", flush=True)
                p_web.terminate()
                sys.exit(p_bot.returncode)
                
            if p_web.poll() is not None:
                print(f"[SYSTEM] [WEB] Prozess ist abgestürzt (Exit Code: {p_web.returncode}). Beende System...", flush=True)
                p_bot.terminate()
                sys.exit(p_web.returncode)
                
            time.sleep(1)
    except KeyboardInterrupt:
        signal_handler(None, None)

if __name__ == "__main__":
    main()
