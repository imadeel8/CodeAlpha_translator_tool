from rest_framework import serializers


class TranslationRequestSerializer(serializers.Serializer):
    text = serializers.CharField(allow_blank=False, trim_whitespace=False)
    source_lang = serializers.CharField(max_length=10, required=False, allow_blank=True)
    # Empty source_lang tells Microsoft Translator to auto-detect the language
    target_lang = serializers.CharField(max_length=10)
