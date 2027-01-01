#!/usr/bin/env python3
"""Update the downloadable home energy workbook to the Ofgem 1 Jan–31 Mar 2027 price cap.

The original workbook generator is not in this repository. This script preserves the
existing workbook's layout, formulas, illustrative usage and chart, and is idempotent.
Usage (from anywhere): python3 scripts/update_home_energy_spreadsheet.py [workbook.xlsx]
"""
import os
import re
import sys
from copy import copy

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT = os.path.join(ROOT, "assets", "downloads", "moneybysharma-home-energy-battery-ev-log.xlsx")
UNIT = 32.69
STANDING = 54.77
URL = "https://www.ofgem.gov.uk/your-energy-supply/your-energy-bill/energy-price-cap-unit-rates-and-standing-charges"
SOURCE = (
    "Source (checked 31 December 2026): Ofgem – Energy price cap unit rates and standing charges "
    "(1 Jan – 31 Mar 2027). GB average, Direct Debit: 32.69p/kWh and 54.77p/day. "
    "No VAT on electricity from 1 October 2026 to 30 June 2027. "
    "The annual example applies these quarterly rates throughout; edit them to match your tariff."
)


def update(path):
    wb = openpyxl.load_workbook(path)
    ws = wb["Monthly Energy & Battery"]
    old, new = (26.32, 54.83), (UNIT, STANDING)
    current = (ws["F11"].value, ws["G11"].value)
    if current not in (old, new):
        raise SystemExit(f"Unexpected benchmark rates in F11/G11: {current}. Check the workbook before updating.")
    if ws["E11"].value == 54.83:
        ws["E11"] = STANDING
    elif ws["E11"].value != STANDING:
        raise SystemExit(f"Unexpected standing charge in E11: {ws['E11'].value}")
    ws["F11"] = UNIT
    ws["G11"] = STANDING
    ws["B4"] = (
        "HOW TO USE: Enter your tariff rates in Row 10 and your monthly kWh readings (Jan–Dec) in the light-teal cells. "
        "Comparison benchmark defaults to the Ofgem Jan–Mar 2027 GB Direct Debit electricity price cap (32.69p/kWh, 54.77p/day)."
    )
    ws["H11"] = (
        "Std Tariff = Ofgem Jan–Mar 2027 GB average electricity price cap (32.69p/kWh, 54.77p/day). Edit to match your region."
    )
    if "B30:M30" not in [str(r) for r in ws.merged_cells.ranges]:
        if any(ws.cell(30, c).value is not None for c in range(1, ws.max_column + 1)):
            raise SystemExit("Row 30 is already in use; not overwriting it.")
        ws.merge_cells("B30:M30")
    ws["B30"] = SOURCE
    ws["B30"].hyperlink = URL
    ws["B30"].font = copy(ws["B29"].font)
    font = copy(ws["B30"].font)
    font.color = "0F4C45"
    font.underline = "single"
    ws["B30"].font = font
    ws["B30"].alignment = copy(ws["B29"].alignment)
    ws.row_dimensions[30].height = 34

    for sheet in wb.worksheets:
        for row in sheet.iter_rows():
            for c in row:
                v = c.value
                if (isinstance(v, (int, float)) and v in old) or (
                    isinstance(v, str) and re.search(r"26\.32|54\.83|Oct(?:ober)?[–-]Dec(?:ember)? 2026", v)
                ):
                    raise SystemExit(f"Old price cap reference remains in {sheet.title}!{c.coordinate}: {v}")
    wb.calculation.fullCalcOnLoad = True
    wb.save(path)
    print(f"Updated {os.path.relpath(path, ROOT)}: {UNIT:.2f}p/kWh, {STANDING:.2f}p/day")


if __name__ == "__main__":
    update(sys.argv[1] if len(sys.argv) > 1 else DEFAULT)
