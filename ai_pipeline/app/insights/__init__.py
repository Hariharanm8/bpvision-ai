"""
BPVision Insights Package
Handles natural language generation, chat engine, and insight templates.
"""

from .nlg_engine import InsightsGenerator
from .chat_engine import ChatEngine
from .templates import InsightTemplates

__all__ = [
    "InsightsGenerator",
    "ChatEngine",
    "InsightTemplates",
]
