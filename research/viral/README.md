# Reproduce a weekly content review

You can compare recent public YouTube uploads without a paid analytics account. Follow the [member evidence contract](../../protocol/MEMBER.md) before changing a skill.

1. Confirm the creator and channel. Some creators have several channels. The channel ID starts with UC.
2. Read https://www.youtube.com/feeds/videos.xml?channel_id=CHANNEL_ID .
3. To separate formats, replace the UC prefix with UULF for long videos or UUSH for Shorts, and pass the result as playlist_id to the same feed URL. These feeds may not exist or contain every upload.
4. Record the access date, publication date, title, URL, views and likes. Use UTC dates consistently. Mark missing values UNKNOWN.
5. Compare uploads of the same format from the same channel. Report the median and sample size. Each feed holds a small recent sample.
6. Open each selected video and check who is speaking. Keep guest statements separate from the host's.
7. If a source fails, record the failure and use another public source. Do not fill gaps with estimates.

Keep raw downloads and private business results outside the repository.

## Weekly reports

- [2026-12-29](2026-12-29.md)
- [2026-12-22](2026-12-22.md)
- [2026-12-15](2026-12-15.md)
