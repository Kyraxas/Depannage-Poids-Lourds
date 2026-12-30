#!/usr/bin/env python3
"""Prépare une nouvelle version du jeu.

    python3 outils/publier.py 1.2 "Première nouveauté" "Deuxième nouveauté"

Ce qui a changé dans jeu/ part tout seul chez les joueurs. Le programme Windows n'est refait que si le lanceur
lui-même a changé (ou avec --lanceur) : son numéro augmente, et les lanceurs déjà installés se remplacent tout seuls.
Il faut Go. Ensuite : git add -A, git commit, git push."""
import datetime, hashlib, json, os, pathlib, subprocess, sys, zipfile
R = pathlib.Path(__file__).resolve().parent.parent; J = R / 'jeu'; V = R / 'version.json'; Z = R / 'Depannage-Poids-Lourds-Windows.zip'
force = '--lanceur' in sys.argv; args = [a for a in sys.argv[1:] if a != '--lanceur']
if not args: sys.exit(__doc__)
nom, notes = args[0], args[1:]
h = lambda b: hashlib.sha256(b).hexdigest()
avant = json.loads(V.read_text('utf-8')) if V.exists() else {}; exe = avant.get('exe') or {'build': 0}
src = hashlib.sha256()
for p in sorted([*R.glob('*.go'), *R.glob('*.syso'), R / 'go.mod', *(p for p in (R / 'vendor').rglob('*') if p.is_file())]): src.update(p.relative_to(R).as_posix().encode() + b'\0' + p.read_bytes())
src = src.hexdigest()
v = {'numero': avant.get('numero', 0) + 1, 'version': nom, 'date': datetime.date.today().isoformat(), 'notes': notes or avant.get('notes', []),
     'web': [{'nom': p.relative_to(J).as_posix(), 'sha256': h(p.read_bytes()), 'taille': p.stat().st_size} for p in sorted(J.rglob('*')) if p.is_file()]}
ecrire = lambda: V.write_bytes((json.dumps(v, ensure_ascii=False, indent=1) + '\n').encode('utf-8'))
refaire = force or exe.get('source') != src or not Z.exists() or h(Z.read_bytes()) != exe.get('sha256')
if refaire:
    v['exe'] = {'build': exe['build'] + 1}; ecrire()  # le programme connaît son propre numéro
    T = R / 'construit'; T.mkdir(exist_ok=True); e = T / 'Depannage Poids Lourds.exe'
    subprocess.run(['go', 'build', '-mod=vendor', '-trimpath', '-ldflags', '-s -w -H windowsgui', '-o', str(e), '.'], cwd=R, check=True, env={**os.environ, 'GOOS': 'windows', 'GOARCH': 'amd64', 'CGO_ENABLED': '0'})
    with zipfile.ZipFile(Z, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as q:
        for f, a in ((e, 'Depannage Poids Lourds.exe'), (R / 'LISEZ-MOI.txt', 'LISEZ-MOI.txt'), (R / 'LICENCES.txt', 'LICENCES.txt')): q.write(f, 'Depannage Poids Lourds/' + a)
    b = Z.read_bytes(); v['exe'].update(sha256=h(b), taille=len(b), source=src)
else: v['exe'] = exe
ecrire()
print(f"Version {nom} : {len(v['web'])} fichiers. Lanceur n° {v['exe']['build']}" + (' refait.' if refaire else ' inchangé.'))
