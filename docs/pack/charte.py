"""
Charte commune des documents du pack de livraison de Paroles.

Même présentation que le pack de SynthéGen (autre projet du formateur) :
A4, couverture à bandeau bleu marine et filet rouge, en-tête et pied de page,
sommaire à points de conduite, tableaux à en-tête bleu marine, encadrés de
couleur, champs à remplir (PDF « remplissable » : cases à cocher et zones de
texte, utilisables dans Acrobat Reader, un navigateur ou Aperçu).

Utilisé par construire_docs.py.
"""
import io
import os
import tempfile

from PIL import Image as ImagePIL
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, CondPageBreak, Flowable, Frame, Image, KeepTogether,
                                NextPageTemplate, PageBreak, PageTemplate, Paragraph, Spacer, Table,
                                TableStyle)
from reportlab.platypus.tableofcontents import TableOfContents

ICI = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------------------
# Couleurs (relevées sur les PDF de SynthéGen)
# ---------------------------------------------------------------------------
MARINE = colors.HexColor('#1F3A5F')
ROUGE = colors.HexColor('#C4161C')
GRIS_TEXTE = colors.HexColor('#5F6670')
GRIS_PIED = colors.HexColor('#90939A')
GRIS_FILET = colors.HexColor('#C7CDD5')
GRIS_CHAMP = colors.HexColor('#9AA3AE')
FOND_LIGNE = colors.HexColor('#F5F7FA')
FOND_INFO = colors.HexColor('#EEF2F7')
VERT = colors.HexColor('#1E9E50')
FOND_VERT = colors.HexColor('#E9F6EE')
FOND_ROUGE = colors.HexColor('#FDECEC')
ORANGE = colors.HexColor('#C77800')

LARGEUR_PAGE, HAUTEUR_PAGE = A4
MARGE_G = MARGE_D = 56
MARGE_H = 62
MARGE_B = 58
LARGEUR_UTILE = LARGEUR_PAGE - MARGE_G - MARGE_D

# ---------------------------------------------------------------------------
# Polices (embarquées dans le dépôt : docs/pack/polices)
# ---------------------------------------------------------------------------
def enregistrer_polices():
    d = os.path.join(ICI, 'polices')
    pdfmetrics.registerFont(TTFont('Sans', os.path.join(d, 'LiberationSans-Regular.ttf')))
    pdfmetrics.registerFont(TTFont('Sans-Gras', os.path.join(d, 'LiberationSans-Bold.ttf')))
    pdfmetrics.registerFont(TTFont('Sans-Ital', os.path.join(d, 'LiberationSans-Italic.ttf')))
    pdfmetrics.registerFont(TTFont('Sans-GrasItal', os.path.join(d, 'LiberationSans-BoldItalic.ttf')))
    pdfmetrics.registerFont(TTFont('Mono', os.path.join(d, 'DejaVuSansMono.ttf')))
    pdfmetrics.registerFontFamily('Sans', normal='Sans', bold='Sans-Gras', italic='Sans-Ital', boldItalic='Sans-GrasItal')


enregistrer_polices()

# ---------------------------------------------------------------------------
# Styles de texte
# ---------------------------------------------------------------------------
S = {
    'corps': ParagraphStyle('corps', fontName='Sans', fontSize=9.5, leading=13.5, spaceAfter=5, textColor=colors.black),
    'h1': ParagraphStyle('h1', fontName='Sans-Gras', fontSize=18, leading=22, textColor=MARINE, spaceBefore=8, spaceAfter=10),
    'h2': ParagraphStyle('h2', fontName='Sans-Gras', fontSize=12.5, leading=16, textColor=MARINE, spaceBefore=8, spaceAfter=6),
    'h3': ParagraphStyle('h3', fontName='Sans-Gras', fontSize=10, leading=13, textColor=colors.black, spaceBefore=6, spaceAfter=4),
    'puce': ParagraphStyle('puce', fontName='Sans', fontSize=9.5, leading=13.5, leftIndent=14, bulletIndent=2, spaceAfter=3),
    'etape': ParagraphStyle('etape', fontName='Sans', fontSize=9.5, leading=13.5, leftIndent=16, bulletIndent=0, spaceAfter=4,
                            bulletFontName='Sans-Gras', bulletFontSize=9),
    'cellule': ParagraphStyle('cellule', fontName='Sans', fontSize=8.3, leading=10.8),
    'cellule_gras': ParagraphStyle('cellule_gras', fontName='Sans-Gras', fontSize=8.3, leading=10.8),
    'entete': ParagraphStyle('entete', fontName='Sans-Gras', fontSize=8.3, leading=10.5, textColor=colors.white),
    'legende': ParagraphStyle('legende', fontName='Sans-Ital', fontSize=7.8, leading=10, textColor=GRIS_TEXTE, alignment=TA_CENTER,
                              spaceBefore=3, spaceAfter=8),
    'code': ParagraphStyle('code', fontName='Mono', fontSize=7.6, leading=10, textColor=colors.black, backColor=FOND_INFO,
                           borderPadding=(4, 6, 4, 6), spaceBefore=4, spaceAfter=8, leftIndent=6, rightIndent=6),
    'encadre_titre': ParagraphStyle('encadre_titre', fontName='Sans-Gras', fontSize=8.8, leading=12, spaceAfter=3),
    'encadre': ParagraphStyle('encadre', fontName='Sans', fontSize=8.8, leading=12.5),
    'libelle': ParagraphStyle('libelle', fontName='Sans-Gras', fontSize=8.3, leading=10.5),
    'question': ParagraphStyle('question', fontName='Sans-Gras', fontSize=9, leading=12, spaceBefore=8, spaceAfter=3),
    'couverture': ParagraphStyle('couverture', fontName='Sans', fontSize=9.5, leading=14, spaceAfter=7),
    'toc0': ParagraphStyle('toc0', fontName='Sans-Gras', fontSize=9, leading=12, spaceBefore=5),
    'toc1': ParagraphStyle('toc1', fontName='Sans', fontSize=7.8, leading=10.5, leftIndent=12, spaceBefore=2.5),
}


def nbsp(texte):
    """Typographie française : espaces insécables à l'intérieur des guillemets et avant « : ; ? ! »."""
    t = texte.replace('« ', '«\u00a0').replace(' »', '\u00a0»')
    for signe in (' :', ' ;', ' ?', ' !'):
        t = t.replace(signe, '\u00a0' + signe[1])
    return t


def P(texte, style='corps'):
    return Paragraph(nbsp(texte), S[style] if isinstance(style, str) else style)


def h1(texte):
    return P(texte, 'h1')


def h2(texte):
    return P(texte, 'h2')


def puces(elements):
    return [Paragraph(nbsp(t), S['puce'], bulletText='•') for t in elements]


def etapes(elements):
    return [Paragraph(nbsp(t), S['etape'], bulletText=str(i + 1)) for i, t in enumerate(elements)]


def code(texte):
    return Paragraph(texte.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;'), S['code'])


def espace(h=6):
    return Spacer(1, h)


# ---------------------------------------------------------------------------
# Tableaux
# ---------------------------------------------------------------------------
def _cellule(v, style='cellule'):
    if isinstance(v, Flowable):
        return v
    return Paragraph(nbsp(str(v)), S[style])


def tableau(entetes, lignes, largeurs, premiere_gras=False, alterner=True, entete_marine=True):
    """Tableau à en-tête bleu marine, filets gris, lignes alternées."""
    total = sum(largeurs)
    largeurs = [l * LARGEUR_UTILE / total for l in largeurs]
    donnees = []
    if entetes:
        donnees.append([_cellule(e, 'entete') for e in entetes])
    for ligne in lignes:
        donnees.append([_cellule(v, 'cellule_gras' if (premiere_gras and i == 0) else 'cellule') for i, v in enumerate(ligne)])
    t = Table(donnees, colWidths=largeurs, repeatRows=1 if entetes else 0)
    style = [
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LINEBELOW', (0, 0), (-1, -1), 0.5, GRIS_FILET),
        ('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET),
    ]
    if entetes:
        style += [('BACKGROUND', (0, 0), (-1, 0), MARINE), ('VALIGN', (0, 0), (-1, 0), 'MIDDLE')]
    if alterner:
        debut = 1 if entetes else 0
        for i in range(debut, len(donnees)):
            if (i - debut) % 2 == 1:
                style.append(('BACKGROUND', (0, i), (-1, i), FOND_LIGNE))
    t.setStyle(TableStyle(style))
    return t


def encadre(titre, texte, genre='info'):
    """Encadré à barre de couleur à gauche : info (bleu), ok (vert), alerte (rouge)."""
    barre, fond, couleur_titre = {
        'info': (MARINE, FOND_INFO, MARINE),
        'ok': (VERT, FOND_VERT, VERT),
        'alerte': (ROUGE, FOND_ROUGE, ROUGE),
    }[genre]
    contenu = []
    if titre:
        contenu.append(Paragraph(titre, ParagraphStyle('t', parent=S['encadre_titre'], textColor=couleur_titre)))
    if isinstance(texte, str):
        texte = [texte]
    for t in texte:
        contenu.append(t if isinstance(t, Flowable) else Paragraph(nbsp(t), S['encadre']))
    t = Table([[contenu]], colWidths=[LARGEUR_UTILE])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), fond),
        ('LINEBEFORE', (0, 0), (0, -1), 3, barre),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 7),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    return KeepTogether([espace(4), t, espace(8)])


# ---------------------------------------------------------------------------
# Figures (captures d'écran)
# ---------------------------------------------------------------------------
class Figures:
    """Numérote les figures ; réduit les captures (JPEG) pour un PDF léger."""

    def __init__(self, dossier):
        self.dossier = dossier
        self.n = 0
        self.tmp = tempfile.mkdtemp(prefix='paroles-figures-')

    def __call__(self, nom, legende, largeur=LARGEUR_UTILE, hauteur_max=290):
        chemin = os.path.join(self.dossier, nom + '.png')
        self.n += 1
        if not os.path.exists(chemin):
            return [encadre('Capture manquante', 'Figure ' + str(self.n) + ' : ' + legende + ' (' + nom + '.png)', 'alerte')]
        im = ImagePIL.open(chemin).convert('RGB')
        if im.width > 1700:
            im = im.resize((1700, round(im.height * 1700 / im.width)), ImagePIL.LANCZOS)
        jpeg = os.path.join(self.tmp, nom + '.jpg')
        im.save(jpeg, 'JPEG', quality=86, optimize=True)
        l = largeur
        h = l * im.height / im.width
        if h > hauteur_max:
            h = hauteur_max
            l = h * im.width / im.height
        image = Image(jpeg, width=l, height=h)
        cadre = Table([[image]], colWidths=[l + 2])
        cadre.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET),
                                   ('LEFTPADDING', (0, 0), (-1, -1), 1), ('RIGHTPADDING', (0, 0), (-1, -1), 1),
                                   ('TOPPADDING', (0, 0), (-1, -1), 1), ('BOTTOMPADDING', (0, 0), (-1, -1), 1)]))
        return [KeepTogether([espace(4), cadre, Paragraph('Figure ' + str(self.n) + ' : ' + legende, S['legende'])])]


# ---------------------------------------------------------------------------
# Champs à remplir (formulaire PDF)
# ---------------------------------------------------------------------------
class CaseACocher(Flowable):
    def __init__(self, nom, taille=9.5, info=''):
        super().__init__()
        self.nom, self.taille, self.info = nom, taille, info
        self.width = self.height = taille

    def draw(self):
        self.canv.acroForm.checkbox(name=self.nom, tooltip=self.info or self.nom, x=0, y=0, size=self.taille,
                                    buttonStyle='check', borderColor=GRIS_CHAMP, fillColor=colors.white,
                                    textColor=MARINE, borderWidth=0.6, forceBorder=True, relative=True)


class ChampTexte(Flowable):
    def __init__(self, nom, largeur, hauteur=18, multiligne=False, info=''):
        super().__init__()
        self.nom, self.width, self.height, self.multiligne, self.info = nom, largeur, hauteur, multiligne, info

    def draw(self):
        self.canv.acroForm.textfield(name=self.nom, tooltip=self.info or self.nom, x=0, y=0, width=self.width,
                                     height=self.height, fontName='Helvetica', fontSize=0 if self.multiligne else 9,
                                     borderColor=GRIS_CHAMP, fillColor=colors.white, textColor=colors.black,
                                     borderWidth=0.6, fieldFlags='multiline' if self.multiligne else '',
                                     forceBorder=True, relative=True)


class CasesLibellees(Flowable):
    """Une ligne de cases à cocher, chacune suivie de son libellé (Gravité : Bloquant, Majeur…)."""

    def __init__(self, prefixe, libelles, largeur):
        super().__init__()
        self.prefixe, self.libelles = prefixe, libelles
        self.width, self.height = largeur, 11

    def draw(self):
        # Libellés espacés selon leur longueur (jamais de chevauchement).
        largeurs = [12.5 + pdfmetrics.stringWidth(lib, 'Sans', 7.8) for lib in self.libelles]
        ecart = max(10, (self.width - sum(largeurs)) / max(1, len(self.libelles) - 1)) if len(self.libelles) > 1 else 0
        ecart = min(ecart, 40)
        x = 0
        for i, lib in enumerate(self.libelles):
            self.canv.acroForm.checkbox(name=self.prefixe + '_' + str(i + 1), tooltip=lib, x=x, y=0.5, size=8.5,
                                        buttonStyle='check', borderColor=GRIS_CHAMP, fillColor=colors.white,
                                        textColor=MARINE, borderWidth=0.6, forceBorder=True, relative=True)
            self.canv.setFont('Sans', 7.8)
            self.canv.setFillColor(colors.black)
            self.canv.drawString(x + 12.5, 2, lib)
            x += largeurs[i] + ecart


class Compteur:
    """Noms de champs uniques dans un document."""

    def __init__(self):
        self.n = 0

    def __call__(self, base):
        self.n += 1
        return base + '_' + str(self.n)


# ---------------------------------------------------------------------------
# Document : couverture, en-tête, pied de page, sommaire
# ---------------------------------------------------------------------------
class DocPack(BaseDocTemplate):
    """Document A4 à la charte du pack, avec sommaire (deux passes) et « Page n / N »."""

    def __init__(self, cible, produit, sous_titre_produit, version, titre, sous_titre, nom_court, pied, **kw):
        super().__init__(cible, pagesize=A4, leftMargin=MARGE_G, rightMargin=MARGE_D, topMargin=MARGE_H,
                         bottomMargin=MARGE_B, title=produit + ' ' + version + ' : ' + titre,
                         author='BTS Audiovisuel, Saint-Genès La Salle', creator='Paroles docs',
                         subject=sous_titre, lang='fr-FR', **kw)
        self.produit, self.sous_titre_produit, self.version = produit, sous_titre_produit, version
        self.titre, self.sous_titre, self.nom_court, self.pied = titre, sous_titre, nom_court, pied
        self.total_pages = 0
        cadre_couv = Frame(MARGE_G, MARGE_B, LARGEUR_UTILE, HAUTEUR_PAGE - MARGE_B - 395, id='couv', showBoundary=0)
        cadre = Frame(MARGE_G, MARGE_B, LARGEUR_UTILE, HAUTEUR_PAGE - MARGE_H - MARGE_B, id='normal', showBoundary=0)
        self.addPageTemplates([PageTemplate('couverture', [cadre_couv], onPage=self._couverture),
                               PageTemplate('normal', [cadre], onPage=self._page)])

    # Couverture : bandeau bleu marine, filet rouge, titre du document.
    def _couverture(self, c, doc):
        c.saveState()
        haut_bandeau = 205
        c.setFillColor(MARINE)
        c.rect(0, HAUTEUR_PAGE - haut_bandeau, LARGEUR_PAGE, haut_bandeau, stroke=0, fill=1)
        c.setFillColor(ROUGE)
        c.rect(0, HAUTEUR_PAGE - haut_bandeau - 8, LARGEUR_PAGE, 8, stroke=0, fill=1)
        c.setFillColor(colors.white)
        c.setFont('Sans-Gras', 30)
        c.drawString(MARGE_G, HAUTEUR_PAGE - 105, self.produit)
        c.setFont('Sans', 11.5)
        c.drawString(MARGE_G, HAUTEUR_PAGE - 133, self.sous_titre_produit)
        c.setFont('Sans', 8.8)
        c.drawString(MARGE_G, HAUTEUR_PAGE - 158, 'Version logicielle ' + self.version)
        c.setFillColor(MARINE)
        c.setFont('Sans-Gras', 27)
        c.drawString(MARGE_G, HAUTEUR_PAGE - 270, self.titre)
        c.setFillColor(GRIS_TEXTE)
        c.setFont('Sans', 14)
        c.drawString(MARGE_G, HAUTEUR_PAGE - 302, self.sous_titre)
        c.setFillColor(GRIS_PIED)
        c.setFont('Sans', 7.3)
        c.drawString(MARGE_G, 30, 'Document généré depuis le dépôt du projet (docs/pack/construire_docs.py).')
        c.restoreState()

    # Pages courantes : en-tête et pied.
    def _page(self, c, doc):
        c.saveState()
        haut = HAUTEUR_PAGE - 40
        c.setFont('Sans-Gras', 7.5)
        c.setFillColor(MARINE)
        c.drawString(MARGE_G, haut, self.produit + ' ' + self.version)
        c.setFont('Sans', 7.5)
        c.setFillColor(GRIS_TEXTE)
        c.drawRightString(LARGEUR_PAGE - MARGE_D, haut, self.nom_court)
        c.setStrokeColor(GRIS_FILET)
        c.setLineWidth(0.6)
        c.line(MARGE_G, haut - 6, LARGEUR_PAGE - MARGE_D, haut - 6)
        c.line(MARGE_G, 40, LARGEUR_PAGE - MARGE_D, 40)
        c.setFillColor(GRIS_PIED)
        c.drawString(MARGE_G, 29, self.pied)
        total = self.total_pages or doc.page
        c.drawRightString(LARGEUR_PAGE - MARGE_D, 29, 'Page ' + str(doc.page) + ' / ' + str(total))
        c.restoreState()

    # Sommaire : chaque titre h1 / h2 y est inscrit.
    def afterFlowable(self, f):
        if isinstance(f, Paragraph) and f.style.name in ('h1', 'h2'):
            niveau = 0 if f.style.name == 'h1' else 1
            texte = f.getPlainText()
            cle = 'h' + str(id(f))
            self.canv.bookmarkPage(cle)
            self.canv.addOutlineEntry(texte, cle, level=niveau, closed=niveau > 0)
            self.notify('TOCEntry', (niveau, texte, self.page, cle))


def sommaire():
    toc = TableOfContents(dotsMinLevel=0)
    toc.levelStyles = [S['toc0'], S['toc1']]
    return [P('Sommaire', ParagraphStyle('som', parent=S['h1'], spaceBefore=0)), toc]


def construire(chemin, fabrique_doc, fabrique_histoire):
    """Deux constructions : la première compte les pages (« Page n / N »), la seconde écrit le fichier."""
    essai = fabrique_doc(io.BytesIO())
    essai.multiBuild(fabrique_histoire())
    doc = fabrique_doc(chemin)
    doc.total_pages = essai.page
    doc.multiBuild(fabrique_histoire())
    return doc.page


def debut_couverture():
    """Après la couverture : passage au gabarit normal."""
    return [NextPageTemplate('normal')]


__all__ = [n for n in dir() if not n.startswith('_')] + ['PageBreak', 'CondPageBreak', 'KeepTogether', 'Spacer',
                                                         'Paragraph', 'ParagraphStyle', 'TA_LEFT', 'mm']
