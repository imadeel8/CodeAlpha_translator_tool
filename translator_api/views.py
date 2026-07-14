import uuid

import requests
from django.conf import settings
from django.views.generic import TemplateView
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .serializers import TranslationRequestSerializer


class TranslatorPageView(TemplateView):
    """Renders the main HTML page (MVT: this is the 'View' that returns the 'Template')."""
    template_name = 'index.html'


class TranslateView(APIView):
    """
    POST /api/translate/
    Body: { "text": "Hello", "source_lang": "en", "target_lang": "fr" }
    source_lang is optional -> Microsoft auto-detects if omitted/blank.
    """

    def post(self, request):
        serializer = TranslationRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        text = data['text']
        target_lang = data['target_lang']
        source_lang = data.get('source_lang', '').strip()

        path = '/translate'
        constructed_url = settings.MS_TRANSLATOR_ENDPOINT.rstrip('/') + path

        params = {
            'api-version': '3.0',
            'to': target_lang,
        }
        if source_lang:
            params['from'] = source_lang

        headers = {
            'Ocp-Apim-Subscription-Key': settings.MS_TRANSLATOR_KEY,
            'Ocp-Apim-Subscription-Region': settings.MS_TRANSLATOR_REGION,
            'Content-type': 'application/json',
            'X-ClientTraceId': str(uuid.uuid4()),
        }

        body = [{'text': text}]

        try:
            response = requests.post(constructed_url, params=params, headers=headers, json=body, timeout=10)
            response.raise_for_status()
        except requests.exceptions.RequestException as e:
            return Response(
                {'error': f'Translation service error: {str(e)}'},
                status=status.HTTP_502_BAD_GATEWAY
            )

        result = response.json()

        try:
            translation = result[0]['translations'][0]['text']
            detected_lang = result[0].get('detectedLanguage', {}).get('language', source_lang)
        except (KeyError, IndexError):
            return Response(
                {'error': 'Unexpected response from translation service', 'raw': result},
                status=status.HTTP_502_BAD_GATEWAY
            )

        return Response({
            'translated_text': translation,
            'detected_source_lang': detected_lang,
            'target_lang': target_lang,
        }, status=status.HTTP_200_OK)
