# Luminara

[![Discord](https://discord.com/api/guilds/661736128373719141/widget.png)](https://discord.luminaramc.org)
[Website](https://luminaramc.org)

## Minecraft handbook feed

`GET /api/docs/` bundles the shared Markdown for LumiGuide. The version 1
response includes `root: "https://luminaramc.org/docs/"`, `menu`, and `pages`.
LumiGuide uses the absolute `root` URL for path validation, direct guide commands,
related links, and the Bedrock website fallback. Keep its trailing slash and
canonical origin; page paths and navigation targets remain `/docs/.../` paths.
Older feeds without `root` remain supported by the plugin.

Pages include `path`, `title`, `description`, `keywords`, `icon`, `extra_buttons`,
and `markdown` without frontmatter. Set optional handbook metadata in a guide's
YAML frontmatter:

```yaml
icon: 'minecraft:item/ender_pearl'
audience: both
extra_buttons:
  - label: 'Get home or meet a friend'
    href: '/docs/travel/homes-and-requests/'
    icon: 'minecraft:item/red_bed'
```

`icon` uses a vanilla item texture identifier. Extra buttons inherit the target
guide's icon when their own icon is omitted. Targets must be canonical guide
paths; website-only and missing targets are excluded from the feed. Buttons
appear before related article links and replace duplicate targets.

`audience` can be `website`, `minecraft`, or `both` (the default). Use standalone
`{/* audience:website */}` or `{/* audience:minecraft */}` blocks closed with
`{/* /audience */}` for individual sections. Leave blank lines around markers;
markers inside fenced code remain literal examples.

Inline Minecraft sprites use `![Paper](minecraft:item/paper)`; add the title
`"sprite-only"` to hide the visible label. Crafting grids use three rows of three
sprite-only images separated by single spaces, with two trailing spaces per row
for Markdown hard line breaks. Website-specific SVG diagrams can live in
`audience:website` blocks beside the Minecraft version.

Deploy the website after changing shared content or feed metadata, then run
`/guide reload` to refresh immediately (otherwise LumiGuide refreshes periodically).
