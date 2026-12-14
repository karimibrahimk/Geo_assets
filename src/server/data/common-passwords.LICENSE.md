# common-passwords.json — source and licence

- Source: SecLists, `Passwords/Common-Credentials/Pwdb_top-1000000.txt` (https://github.com/danielmiessler/SecLists).
- Licence: MIT, Copyright (c) 2018 Daniel Miessler. MIT permits use, copy, modification and distribution if the
  copyright and permission notice are kept; this note keeps them (full text: the SecLists `LICENSE` file).
- Derived file (a JSON array): only entries of 15–128 printable ASCII characters (shorter ones are already refused by the length
  rule, ADR-0007), lower-cased, sorted, unique. A password is refused if its lower-cased form is in the list.
- Chosen at T-06 (ADR-0007, Ask first), approved by the user on 2026-12-14.
