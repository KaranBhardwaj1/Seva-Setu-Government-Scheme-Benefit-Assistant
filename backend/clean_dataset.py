import pandas as pd
import json
import re
from pathlib import Path

file = next(Path("kaggle_dataset").rglob("updated_data.csv"))

df = pd.read_csv(file)

df = df.drop(columns=["Unnamed: 9"], errors="ignore")

df = df.drop_duplicates()

df = df.fillna("")

def clean(text):
    text = str(text).strip()
    text = re.sub(r"[ \t]+", " ", text)
    return text

def split_values(text):
    return [
        value.strip()
        for value in str(text).split(",")
        if value.strip()
    ]

schemes = []

for _, row in df.iterrows():

    scheme = {
        "name": clean(row["scheme_name"]),
        "slug": clean(row["slug"]),
        "description": clean(row["details"]),
        "benefits": clean(row["benefits"]),
        "eligibility": clean(row["eligibility"]),
        "application": clean(row["application"]),
        "documents": clean(row["documents"]),
        "level": clean(row["level"]),
        "category": clean(row["schemeCategory"]),
        "tags": split_values(row["tags"]),
        "source": "Kaggle"
    }

    schemes.append(scheme)

with open("cleaned_schemes.json", "w", encoding="utf-8") as f:
    json.dump(schemes, f, indent=4, ensure_ascii=False)

print("Dataset cleaned successfully")
print("Total schemes:", len(schemes))
print("Saved as cleaned_schemes.json")

print("\nSample cleaned scheme:")
print(json.dumps(schemes[0], indent=4, ensure_ascii=False))
