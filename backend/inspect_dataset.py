import pandas as pd
from pathlib import Path

folder = Path("kaggle_dataset")

for file in folder.rglob("*"):

    if file.suffix.lower() == ".csv":

        print("\nFile Name:", file.name)

        df = pd.read_csv(file)

        print("\nTotal Schemes:", len(df))

        print("\nColumn Names:")
        print(df.columns.tolist())

        print("\nMissing Values:")
        print(df.isnull().sum())

        print("\nDuplicate Rows:")
        print(df.duplicated().sum())

        print("\nSample Scheme:")
        if not df.empty:
            print(df.iloc[0].to_string())

    elif file.is_file():
        print("\nOther File:", file.name)