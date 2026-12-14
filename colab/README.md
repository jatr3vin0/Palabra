# Colab: F5 voice on a free GPU
Open: https://colab.research.google.com/github/jatr3vin0/Palabra/blob/palabra-rebuild/colab/palabra_voice.ipynb
Steps are inside the notebook (GPU T4, a Hugging Face write token as the Colab secret `HF_TOKEN`, then Run all).
Results go to the public dataset `<your-hf-user>/palabra-voz`; the maintainer pulls them with
`snapshot_download(repo_id, repo_type="dataset")` → `python scripts/voice-f5/f5_install.py --out <downloaded>/out` → `bun run voice:check`.
