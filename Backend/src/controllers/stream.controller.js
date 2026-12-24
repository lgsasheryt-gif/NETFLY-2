const fs = require("fs");
const path = require("path");
const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const streamService = require("../services/stream.service");
const env = require("../config/env");

/**
 * Step 1 for players: fetch stream metadata + signed playback URL.
 * Requires an active Standard/Premium subscription.
 */
const getStreamInfo = asyncHandler(async (req, res) => {
  const grant = await streamService.issuePlaybackGrant(
    req.params.contentId,
    req.profile,
    req.query
  );
  ApiResponse.success(res, { data: grant });
});

/**
 * Step 2 for players: consume the signed URL.
 * - If the content has a localFile and STREAM_LOCAL_DIR is configured, the
 *   file is served inline with full HTTP Range support (chunked seeking).
 * - Otherwise the client is redirected (302) to the remote CDN URL.
 */
const play = asyncHandler(async (req, res) => {
  const { decoded, media } = await streamService.verifyGrant(req.query.token);

  if (!media.localFile || !env.STREAM_LOCAL_DIR) {
    if (!media.videoUrl) {
      return res
        .status(404)
        .json({ success: false, message: "No media source configured for this title" });
    }
    return res.redirect(media.videoUrl);
  }

  const filePath = path.join(env.STREAM_LOCAL_DIR, path.basename(media.localFile));
  if (!fs.existsSync(filePath)) {
    return res
      .status(404)
      .json({ success: false, message: "Local media file missing" });
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    const start = match && match[1] ? parseInt(match[1], 10) : 0;
    const end = match && match[2] ? parseInt(match[2], 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": media.videoType === "hls" ? "application/vnd.apple.mpegurl" : "video/mp4",
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      "Content-Length": fileSize,
      "Accept-Ranges": "bytes",
      "Content-Type": media.videoType === "hls" ? "application/vnd.apple.mpegurl" : "video/mp4",
    });
    fs.createReadStream(filePath).pipe(res);
  }
});

module.exports = { getStreamInfo, play };
