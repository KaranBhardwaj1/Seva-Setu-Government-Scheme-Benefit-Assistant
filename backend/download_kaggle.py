import kagglehub
import shutil
from pathlib import Path

path = kagglehub.dataset_download(
    "jainamgada45/indian-government-schemes"
)

shutil.copytree(path, "kaggle_dataset", dirs_exist_ok=True)

print("Dataset downloaded successfully")

for file in Path("kaggle_dataset").rglob("*"):
    if file.is_file():
        print(file)