#!/usr/bin/env python3
"""Génère les guides tirés des données (src/data/players.generated.json), en FR et EN. Lancer : python3 tools/guides/gen_guides.py"""
import json, re, os
D = json.load(open('src/data/players.generated.json'))
OUT = 'content/guides'
BARS = [('physical_ability','Physique','Physical'),('special_ability','Capacité spéciale','Special ability'),('spirit','Mental','Spirit'),('stamina','Endurance','Stamina'),('technique','Technique','Technique')]
SRC = ('relevé en jeu, version EU 101.109.21', 'collected in game, EU version 101.109.21')
DATE = '2026-11-27'
def tot(p): return sum((p.get('statsBars') or {}).values())
def bars(p, lang):
    b = p.get('statsBars') or {}
    return ' · '.join(f"{(f if lang=='fr' else e)} {b.get(k,'–')}" for k,f,e in BARS)
def write(slug, cat, players, fr, en):
    for lang, (title, summ, body) in (('fr', fr), ('en', en)):
        src = SRC[0 if lang=='fr' else 1]
        pl = f"players: {', '.join(players)}\n" if players else ''
        open(f"{OUT}/{slug}.{lang}.md",'w').write(f"---\ntitle: {title}\nsummary: {summ}\ncategory: {cat}\nstatus: validated\nsource: {src}\nupdated: {DATE}\n{pl}---\n{body.strip()}\n")
players = [p for p in D if p.get('statsBars')]
def uniq(): return [p for p in D if not p['slug'].startswith(('zone-','miracle-'))]

# --- Guides par école ---
SCH_EN = {'Lycée Seirin':'Seirin High','Lycée Kaijô':'Kaijô High','Lycée Shûtoku':'Shûtoku High','Tôô Gakuen':'Tôô Academy','Lycée Yôsen':'Yôsen High','Lycée Rakuzan':'Rakuzan High'}
for school, en_name in SCH_EN.items():
    ps = [p for p in D if p.get('school')==school and not p['slug'].startswith('miracle-')]
    ps.sort(key=lambda p:(-(tot(p)), p['name']))
    bonds = {}
    for p in ps:
        for b in p.get('bonds',[]): bonds.setdefault(b['name'], b['members'])
    def sec(lang):
        rows = '\n'.join(f"- **{p['name']}** ({p.get('position') or '—'}) : {bars(p,lang)}" for p in ps)
        bl = '\n'.join(f"- **{n}** : {', '.join(m)}" for n,m in bonds.items()) or ('- Aucun lien relevé.' if lang=='fr' else '- No bond collected.')
        return rows, bl
    r_fr,b_fr = sec('fr'); r_en,b_en = sec('en')
    slug = 'ecole-' + re.sub(r'[^a-z]','-', school.lower().replace('ô','o').replace('û','u').replace('é','e')).strip('-').replace('lycee-','')
    write(slug,'bases',[p['slug'] for p in ps][:8],
      (f"{school} : l'équipe en un coup d'œil", f"Les {len(ps)} joueurs de {school} disponibles, leurs postes, leurs barres de stats et leurs liens.",
       f"Voici les joueurs de **{school}** présents dans le jeu, du plus complet au moins complet selon le total de leurs barres de stats.\n\n## Effectif\n\n{r_fr}\n\n## Liens de l'équipe\n\nUn lien (bond) donne des bonus aux joueurs réunis : il faut posséder les membres listés.\n\n{b_fr}\n\n## Comment s'en servir\n\nChaque fiche détaille les compétences, les nœuds d'éveil et les skins du joueur : ouvre-la depuis la page Joueurs."),
      (f"{en_name}: the team at a glance", f"The {len(ps)} {en_name} players available, with positions, stat bars and bonds.",
       f"These are the **{en_name}** players in the game, from most to least complete according to the total of their stat bars.\n\n## Roster\n\n{r_en}\n\n## Team bonds\n\nA bond gives bonuses to the players it brings together: you need the listed members.\n\n{b_en}\n\n## How to use this\n\nEach player page details skills, awakening nodes and skins: open it from the Players page."))

# --- Guides par poste ---
POS = {'PG':('Meneurs (PG)','Point guards (PG)'),'SG':('Arrières (SG)','Shooting guards (SG)'),'SF':('Ailiers (SF)','Small forwards (SF)'),'PF':('Ailiers forts (PF)','Power forwards (PF)'),'C':('Pivots (C)','Centers (C)')}
for pos,(fr_n,en_n) in POS.items():
    ps = sorted([p for p in D if p.get('position')==pos], key=lambda p:(-tot(p),p['name']))
    def lines(lang): return '\n'.join(f"{i+1}. **{p['name']}** : {bars(p,lang)} (total {tot(p)})" for i,p in enumerate(ps))
    best = {k:max(ps,key=lambda p:p['statsBars'].get(k,0)) for k,_,_ in BARS}
    hl_fr = '\n'.join(f"- {f} : {best[k]['name']} ({best[k]['statsBars'][k]}/5)" for k,f,_ in BARS)
    hl_en = '\n'.join(f"- {e}: {best[k]['name']} ({best[k]['statsBars'][k]}/5)" for k,_,e in BARS)
    write('poste-'+pos.lower(),'bases',[p['slug'] for p in ps][:6],
      (f"Les {fr_n}", f"Tous les joueurs au poste {pos}, classés par total de barres, et le meilleur de chaque barre.",
       f"Ce guide réunit les {len(ps)} joueurs au poste **{pos}**. Le total additionne les cinq barres de stats (sur 5 chacune).\n\n## Classement par total\n\n{lines('fr')}\n\n## Le meilleur de chaque barre\n\n{hl_fr}"),
      (f"{en_n}", f"Every {pos} player ranked by bar total, and the best of each bar.",
       f"This guide gathers the {len(ps)} players at the **{pos}** position. The total adds the five stat bars (out of 5 each).\n\n## Ranking by total\n\n{lines('en')}\n\n## Best of each bar\n\n{hl_en}"))

# --- Records de barres ---
def rec(lang):
    out=[]
    for k,f,e in BARS:
        m = max(p['statsBars'].get(k,0) for p in players)
        names = ', '.join(p['name'] for p in players if p['statsBars'].get(k)==m)
        out.append(f"## {f if lang=='fr' else e}\n\n{m}/5 : {names}.")
    return '\n\n'.join(out)
write('meilleures-barres-de-stats','bases',[],
  ("Qui domine chaque barre de stats","Pour chacune des cinq barres, les joueurs qui atteignent le maximum.","Les cinq barres du jeu sont notées sur 5. Voici qui atteint le maximum pour chacune.\n\n"+rec('fr')),
  ("Who tops each stat bar","For each of the five bars, the players who reach the maximum.","The game's five bars are rated out of 5. Here is who reaches the maximum for each one.\n\n"+rec('en')))

# --- Liens (bonds) ---
allb = {}
for p in D:
    for b in p.get('bonds',[]): allb.setdefault(b['name'], b)
def bl(lang):
    out=[]
    for n,b in sorted(allb.items()):
        d = b['description']; t = re.search(r'Talent — (.*?)\. Éveil', d)
        out.append(f"## {n}\n\n{'Membres' if lang=='fr' else 'Members'} : {', '.join(b['members'])}." + (f"\n\n{'Bonus de talent' if lang=='fr' else 'Talent bonuses'} : {t.group(1)}." if t else ''))
    return '\n\n'.join(out)
write('tous-les-liens','systemes',[],
  ("Tous les liens (bonds) et leurs membres","La liste des liens relevés, leurs membres et leurs bonus de talent.","Un lien (bond) réunit plusieurs joueurs et débloque des bonus de talent et d'éveil. Voici tous ceux qui ont été relevés.\n\n"+bl('fr')),
  ("Every bond and its members","The collected bonds, their members and talent bonuses.","A bond brings several players together and unlocks talent and awakening bonuses. Here are all the ones collected.\n\n"+bl('en')))

# --- Skins ---
def sk(lang):
    out=[]
    for p in uniq():
        s = p.get('skins') or []
        if s: out.append(f"- **{p['name']}** : " + ', '.join(f"{x['name']} ({x.get('bonus') or '—'})" for x in s))
    return '\n'.join(out)
write('skins-et-bonus','systemes',[],
  ("Tous les skins et leurs bonus","Pour chaque joueur, ses skins et le bonus de chacun.","Un skin change l'apparence du joueur et peut donner un bonus d'attribut. Voici ceux relevés pour chaque joueur.\n\n"+sk('fr')),
  ("All skins and their bonuses","For each player, their skins and the bonus of each.","A skin changes a player's look and can give an attribute bonus. Here are the ones collected for each player.\n\n"+sk('en')))

# --- Compétences ultimes ---
def ult(lang):
    out=[]
    for p in uniq():
        u=[s for s in p['skills'] if s.get('isUltimate')]
        if u: out.append(f"- **{p['name']}** : {u[0]['name']}")
    return '\n'.join(out)
write('competences-ultimes','attaque',[],
  ("Les compétences ultimes de chaque joueur","La compétence ultime (emplacement 5) de chaque joueur.","Chaque joueur possède cinq emplacements de compétences ; le cinquième est la compétence ultime. Voici laquelle pour chacun.\n\n"+ult('fr')+"\n\nLa description complète et le texte de talent de chaque compétence sont sur la fiche du joueur."),
  ("Every player's ultimate skill","Each player's ultimate skill (slot 5).","Each player has five skill slots; the fifth is the ultimate skill. Here is which one for each player.\n\n"+ult('en')+"\n\nThe full description and talent text of each skill are on the player's page."))

# --- Éveils : effets chiffrés ---
def ev(lang):
    out=[]
    for p in uniq():
        n=[x for x in (p.get('awakening') or {}).get('nodes',[]) if x.get('effect')]
        if n: out.append(f"- **{p['name']}** : " + ', '.join(f"{x['index']} {x['name']} ({x['effect']})" for x in n))
    return '\n'.join(out)
write('eveils-effets-chiffres','progression',[],
  ("Les effets chiffrés des éveils","Les nœuds d'éveil qui donnent un bonus chiffré, joueur par joueur.","Chaque nœud d'éveil (I à VI) a un nom et une description ; certains donnent en plus un bonus chiffré. Voici ces bonus.\n\n"+ev('fr')),
  ("Numbered awakening effects","Awakening nodes that give a numbered bonus, player by player.","Each awakening node (I to VI) has a name and a description; some also give a numbered bonus. Here are those bonuses.\n\n"+ev('en')))

# --- Builds par poste : skins, liens, éveils ---
def build(lang):
    out=[]
    for pos,(fr_n,en_n) in POS.items():
        ps=[p for p in D if p.get('position')==pos]
        lines=[]
        for p in sorted(ps,key=lambda p:p['name']):
            sk=', '.join(f"{x['name']} ({x['bonus']})" for x in (p.get('skins') or []) if x.get('bonus') and 'Aucun' not in x['bonus'])
            bd=', '.join(b['name'] for b in p.get('bonds',[]))
            ev=', '.join(f"{x['name']} ({x['effect']})" for x in (p.get('awakening') or {}).get('nodes',[]) if x.get('effect'))
            parts=[]
            if sk: parts.append(('Skins : ' if lang=='fr' else 'Skins: ')+sk)
            if bd: parts.append(('Liens : ' if lang=='fr' else 'Bonds: ')+bd)
            if ev: parts.append(('Éveil : ' if lang=='fr' else 'Awakening: ')+ev)
            if parts: lines.append(f"- **{p['name']}** : "+' — '.join(parts))
        out.append(f"## {fr_n if lang=='fr' else en_n}\n\n"+'\n'.join(lines))
    return '\n\n'.join(out)
write('builds-par-poste','progression',[],
  ("Builds par poste : skins, liens et éveils","Pour chaque poste, ce qui renforce chaque joueur : bonus de skin, liens et éveils chiffrés.","Pour construire un joueur, trois leviers existent : le **skin** (bonus d'attribut), les **liens** (bonus de talent et d'éveil avec d'autres joueurs) et les **nœuds d'éveil** chiffrés. Voici, poste par poste, ce que chaque joueur peut recevoir.\n\n"+build('fr')),
  ("Builds by position: skins, bonds and awakenings","For each position, what strengthens each player: skin bonuses, bonds and numbered awakenings.","To build a player, three levers exist: the **skin** (attribute bonus), **bonds** (talent and awakening bonuses with other players) and numbered **awakening nodes**. Here, position by position, is what each player can get.\n\n"+build('en')))
