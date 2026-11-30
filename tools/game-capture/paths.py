"""Chemins partagés par les outils de capture. Tout est relatif au dépôt :
le relevé du jeu vit dans <dépôt>/datamine (autre emplacement : variable KUROKO_CAPTURES_DIR)."""
import os

TOOLS = os.path.dirname(os.path.abspath(__file__))           # tools/game-capture
REPO = os.path.dirname(os.path.dirname(TOOLS))                # racine du dépôt
DATAMINE = os.environ.get("KUROKO_CAPTURES_DIR") or os.path.join(REPO, "datamine")
CAPTURES = os.path.join(DATAMINE, "captures")
EXTRACTED = os.path.join(DATAMINE, "extracted")
PUBLIC = os.path.join(REPO, "public")
