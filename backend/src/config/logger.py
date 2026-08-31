# Simple logger — prints messages to terminal

import logging
import sys

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

logger = logging.getLogger("tripcraft")
logger.setLevel(logging.DEBUG)

# Only add handler once
if not logger.handlers:
    handler = logging.StreamHandler(sys.stdout)

    handler.setFormatter(
        logging.Formatter(
            "%(asctime)s [%(levelname)s] %(message)s",
            datefmt="%H:%M:%S"
        )
    )

    logger.addHandler(handler)