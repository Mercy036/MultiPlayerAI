---
name: google-genai-docs
description: Official Google GenAI SDK documentation for function calling and structured outputs. Use this skill whenever implementing LLM interactions with Gemini 2.0+ models.
---

# Google GenAI SDK Reference

This skill contains the official documentation for the google-genai Python SDK, specifically for:
- Structured Output Enforcement (Pydantic JSON Schemas)
- Function Calling / Tool Use
- Interactions API (client.interactions.create)

## Available Documentation Files
- function_calling_docs.md: Details how to define custom functions, Pydantic tools, and execute remote/local function calls in parallel or compositionally.
- structured_output_docs.md: Details how to force the LLM to reply strictly following a Pydantic schema using the response_schema parameter.

## Instructions
When implementing LLM calls in this project, do NOT use LangChain or other legacy wrappers for Gemini. 
ALWAYS use the official google-genai SDK and refer to these markdown files if you are unsure of the exact syntax.
