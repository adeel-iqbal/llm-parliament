"""Utilities for processing file attachments into LLM-compatible message content."""

import base64
from typing import List, Dict, Any, Union


def build_content_with_attachments(
    text: str,
    attachments: List[Dict[str, str]] = None
) -> Union[str, List[Dict[str, Any]]]:
    """
    Build a message content value that includes text and any attachments.

    For messages without attachments, returns a plain string.
    For messages with attachments, returns an array of content parts
    compatible with OpenAI's multimodal API format.
    """
    if not attachments:
        return text

    content_parts = [{"type": "text", "text": text}]

    for att in attachments:
        mime_type = att["mime_type"]
        data = att["data"]
        filename = att["filename"]

        if mime_type.startswith("image/"):
            content_parts.append({
                "type": "image_url",
                "image_url": {
                    "url": f"data:{mime_type};base64,{data}"
                }
            })
        elif mime_type == "application/pdf":
            try:
                pdf_bytes = base64.b64decode(data)
                pdf_text = _extract_pdf_text(pdf_bytes)
                content_parts.append({
                    "type": "text",
                    "text": f"\n\n[Attached PDF: {filename}]\n{pdf_text}"
                })
            except Exception:
                content_parts.append({
                    "type": "text",
                    "text": f"\n\n[Attached PDF: {filename}] (could not extract text)"
                })
        else:
            # Text files, CSVs, markdown, etc.
            try:
                text_content = base64.b64decode(data).decode("utf-8")
                content_parts.append({
                    "type": "text",
                    "text": f"\n\n[Attached file: {filename}]\n```\n{text_content}\n```"
                })
            except Exception:
                content_parts.append({
                    "type": "text",
                    "text": f"\n\n[Attached file: {filename}] (could not decode)"
                })

    return content_parts


def _extract_pdf_text(pdf_bytes: bytes) -> str:
    """Extract text from PDF bytes."""
    try:
        from pypdf import PdfReader
        import io
        reader = PdfReader(io.BytesIO(pdf_bytes))
        text = ""
        for page in reader.pages:
            text += page.extract_text() or ""
        return text.strip() or "(No extractable text in PDF)"
    except ImportError:
        return "(PDF text extraction not available - install pypdf)"
