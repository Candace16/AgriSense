"""AgriSense Knowledge Service.

Provides bilingual (Hindi / English) lookup for crop diseases, symptoms,
and verified treatment recommendations (organic & chemical options).
"""

import json
import os
from typing import Dict, Optional
from agrisense.api.schemas import TreatmentDetail, TreatmentOption


class KnowledgeService:
    def __init__(self, knowledge_file_path: Optional[str] = None):
        if not knowledge_file_path:
            # Look up standard path
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            knowledge_file_path = os.path.join(base_dir, "knowledge", "diseases.json")

        self.knowledge_path = knowledge_file_path
        self._db: Dict[str, Dict] = {}
        self.reload()

    def reload(self) -> None:
        """Loads knowledge JSON from disk."""
        symptoms_path = os.path.join(os.path.dirname(self.knowledge_path), "symptoms.json")
        self._symptoms = {}
        if os.path.isfile(symptoms_path):
            with open(symptoms_path, encoding="utf-8") as stream:
                self._symptoms = json.load(stream)
        if os.path.exists(self.knowledge_path):
            with open(self.knowledge_path, "r", encoding="utf-8") as f:
                self._db = json.load(f)
            print(f"[Knowledge Base] Loaded {len(self._db)} disease entries from {self.knowledge_path}")
        else:
            print(f"[Knowledge Base Warning] Knowledge file {self.knowledge_path} not found.")

    def get_treatment(self, class_id: str, lang: str = "en") -> Optional[TreatmentDetail]:
        """Returns structured treatment details in specified language (en or hi)."""
        entry = self._db.get(class_id)
        if not entry:
            return None

        org = entry.get("organic_treatment", {})
        chem = entry.get("chemical_treatment", {})

        if lang == "hi":
            organic_opt = TreatmentOption(
                name=org.get("name_hi", org.get("name_en", "जैविक उपचार")),
                dosage=org.get("dosage_hi", org.get("dosage", "")),
                timing=org.get("timing_hi", org.get("timing", "")),
                precautions=org.get("precautions_hi", org.get("precautions", "")),
            )
            chemical_opt = TreatmentOption(
                name=chem.get("name_hi", chem.get("name_en", "रासायनिक उपचार")),
                dosage=chem.get("dosage_hi", chem.get("dosage", "")),
                timing=chem.get("timing_hi", chem.get("timing", "")),
                precautions=chem.get("precautions_hi", chem.get("precautions", "")),
            )
        else:
            organic_opt = TreatmentOption(
                name=org.get("name_en", "Organic Treatment"),
                dosage=org.get("dosage", ""),
                timing=org.get("timing", ""),
                precautions=org.get("precautions", ""),
            )
            chemical_opt = TreatmentOption(
                name=chem.get("name_en", "Chemical Treatment"),
                dosage=chem.get("dosage", ""),
                timing=chem.get("timing", ""),
                precautions=chem.get("precautions", ""),
            )

        return TreatmentDetail(organic=organic_opt, chemical=chemical_opt)

    def get_localized_names(self, class_id: str, lang: str = "en") -> Dict[str, str]:
        """Resolves crop name and disease name in either English or Hindi."""
        entry = self._db.get(class_id)
        if not entry:
            # Parse from class_id string as fallback
            parts = class_id.split("___")
            crop = parts[0].replace("_", " ")
            disease = parts[1].replace("_", " ") if len(parts) > 1 else "Unknown"
            return {"crop": crop, "disease": disease}

        if lang == "hi":
            return {
                "crop": entry.get("crop_hi", entry.get("crop", "फसल")),
                "disease": entry.get("disease_hi", entry.get("disease", "रोग")),
            }
        return {
            "crop": entry.get("crop", "Crop"),
            "disease": entry.get("disease", "Disease"),
        }

    def get_all_classes(self) -> list:
        """Returns list of all registered class IDs in the knowledge database."""
        return list(self._db.keys())

    def typical_symptoms(self, class_id: str, lang: str) -> Optional[str]:
        entry = self._symptoms.get(class_id) or self._db.get(class_id, {})
        return entry.get("symptoms_hi" if lang == "hi" else "symptoms_en") or entry.get("symptoms_en")


# Singleton instance
knowledge_service = KnowledgeService()
