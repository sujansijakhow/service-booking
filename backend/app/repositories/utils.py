def escape_like(value: str) -> str:
    # Without this a search for "%" or "_" would behave like a wildcard
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
