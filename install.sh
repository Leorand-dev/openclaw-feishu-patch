#!/usr/bin/env bash
# Apply the Feishu tool-summary aggregation fix (wayE) to an installed
# @openclaw/feishu monitor bundle.
#
# Usage:
#   ./install.sh [--check|--dry-run|--rollback|--restart|--version] <path-to-installed-monitor.account-*.mjs>
#
#   (default)   back up -> patch -> verify hash -> atomic replace
#   --check     report pristine/patched/unknown and exit (no changes)
#   --dry-run   validate the exact build and print what would happen
#   --rollback  restore the newest pristine backup (monitor and channel)
#   --restart   after a successful apply/rollback, restart the gateway and probe /health
#   --version   print the patch version and the supported builds
#   --help      print this usage
#
# Exit codes (the contract tools/check_docs.py and the docs are written against):
#   0  success, including --check / --dry-run / --version / --help
#   1  usage error, or the target is not a recognised build (status=unknown)
#   2  the patch does not apply, or a hash verification failed
#   3  another install holds the lock
#   4  the channel-bundle phase failed (staging leaves live files untouched;
#      a commit failure attempts compensation and reports both remaining hashes)
#   5  --restart could not restart the gateway or the health probe failed
#   6  rollback / in-place upgrade is impossible (no hash-matching pristine backup)
#
# The target is the plugin's compiled bundle, typically found under:
#   <openclaw-home>/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs
#
# The installer detects the target's build by SHA-256, selects the matching
# per-version patch, and applies it. It is idempotent: re-running on an
# already-patched file reports "already patched".
#
# In-place upgrade: a bundle patched by an *older* release is recognised through
# the generated KNOWN_PATCHED list. Because the patch is generated against the
# pristine bytes, the installer restores a pristine copy from a sibling
# `.monitor.backup-*.mjs` whose hash matches, then patches forward. If no
# pristine backup is left, the plugin has to be reinstalled first.
set -euo pipefail

# Byte-wise collation and English messages: backup ordering, `[[ a < b ]]` and
# the `patch` output must not depend on the operator's locale.
export LC_ALL=C

HERE="$(cd "$(dirname "$0")" && pwd)"

# Tunables (environment overrides exist for the ones an operator may need).
KEEP_BACKUPS="${KEEP_BACKUPS:-3}"
LOCK_STALE_SECONDS="${LOCK_STALE_SECONDS:-900}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:18789/health}"
GATEWAY_UNIT="${GATEWAY_UNIT:-openclaw-gateway.service}"
LAUNCHD_LABEL="${LAUNCHD_LABEL:-ai.openclaw.gateway}"
RESTART_ATTEMPTS="${RESTART_ATTEMPTS:-8}"
RESTART_INTERVAL="${RESTART_INTERVAL:-5}"
RESTART_INITIAL_WAIT="${RESTART_INITIAL_WAIT:-2}"

TAB=$'\t'

# ---- exit codes -------------------------------------------------------------
EX_OK=0
EX_USAGE=1
EX_PATCH=2
EX_LOCK=3
EX_CHANNEL=4
EX_RESTART=5
EX_NOBACKUP=6

# ---- EPIPE-safe output ------------------------------------------------------
# A consumer that closes the pipe early (`./install.sh "$T" | grep -q ...`,
# `| head -1`) makes a trailing write fail with "write error: Broken pipe".
# out()/err() therefore never abort the installer; they count the failed writes
# instead and cleanup() reports the count, so a full disk or a dead stdout is
# visible instead of being swallowed.
OUT_WRITE_ERRORS=0
ERR_WRITE_ERRORS=0
out() {
  if ! printf '%s\n' "$*" 2>/dev/null; then
    OUT_WRITE_ERRORS=$((OUT_WRITE_ERRORS + 1))
  fi
  return 0
}
err() {
  if ! printf '%s\n' "$*" >&2 2>/dev/null; then
    ERR_WRITE_ERRORS=$((ERR_WRITE_ERRORS + 1))
  fi
  return 0
}
# Ignore SIGPIPE so an early-closing consumer turns into an ordinary EPIPE write
# error that out()/err() count, instead of killing the installer mid-run (which
# used to leave the install lock behind and make the whole pipeline exit non-zero).
trap '' PIPE

usage() {
  err "usage: $0 [--check|--dry-run|--rollback|--restart|--version|--help] <path-to-monitor.account-*.mjs>"
  err "exit codes: 0 ok | 1 usage/unknown target | 2 patch or hash failure | 3 lock held | 4 channel phase | 5 restart/health | 6 no pristine backup"
}

die_code() {
  local code="$1"
  shift
  err "error: $*"
  exit "$code"
}

die() {
  die_code "$EX_USAGE" "$@"
}

sum() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | cut -d' ' -f1
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | cut -d' ' -f1
  else
    die "neither sha256sum nor shasum is available"
  fi
}

# BEGIN GENERATED VERSIONS
PATCH_VERSION="5.26"
VERSIONS=(
  "2026.11.1	6dbfa74bcad154b68d206f7d54883b8679a3b308332954a29f2d0f91af7bddb7	258a4c484ce018f1bf23330488f103ce059fd01c113b11df90a23169213c17ec	96e8d56000099b288abd3f4ad18b5a1c25d48e970178f79a5f568402af7fe78d	patches/2026.11.1/feishu-tool-aggregation.patch	-	-	-	-"
  "2026.11.2	44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6	3f881e87fd5f763ad9bcf2b599858618eca17f98872aa0deb8bdcfa0480cd38e	7c7bd2e92f065e534ea1b5a3af1f68f98718310e33bce8cbc1e4e81ff4a50b35	patches/2026.11.2/feishu-tool-aggregation.patch	-	-	-	-"
  "2026.11.3	44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6	3f881e87fd5f763ad9bcf2b599858618eca17f98872aa0deb8bdcfa0480cd38e	7c7bd2e92f065e534ea1b5a3af1f68f98718310e33bce8cbc1e4e81ff4a50b35	patches/2026.11.3/feishu-tool-aggregation.patch	-	-	-	-"
  "2026.11.5	8d5cfbd6d9baf330da775a20850de522e62802d211d43f8af91f5063266d9e07	cb9c1eedd73958b3084c72e5a44aa3df3871cd088c9b87e281c4e97f82f3e7e1	f8854896382e11bfa59b309721fb43fcb5377cee62190e00aee1d94ab6d1769e	patches/2026.11.5/feishu-tool-aggregation.patch	-	-	-	-"
  "2026.11.6	36a2c58e4e0b8887e372cf881321c4c0c876a35e9039f5b6b72326122d29517c	8e7f5f5f4ffbea6fa5b2291953cc323c61881981ee1e58b3e238c5bb736587dd	6cfb4e64dab5822619ce826ae61d57d3ffaa4ceb9fb71896e827c391a1728133	patches/2026.11.6/feishu-tool-aggregation.patch	-	-	-	-"
  "2026.11.7	1bee687d4849b1628d536ee8490f66b6ae761d2bfc980fd24ffaa53a4259d74e	c5175b2cbe946cd60c1df09871e0ccdb25e2c99ccb22a1774105df4ab8b35965	60176a5546782dc821a7611015c96d2bb72da4ad0b3762035cbd901fbf9769c5	patches/2026.11.7/feishu-tool-aggregation.patch	-	-	-	-"
  "2026.11.9	359a1e8eb4e072a0f6cccd3f0b7cb63a4cec4194d678e87c286737a4bab5b880	07b165dd19a4b529571b22646d7f8441fa34b07f41926cf37f1e8e268e091bc7	7dc969f49c0da7a7f18569c772ba0a27b93de7b637990d3f5f8af42e03cb42a0	patches/2026.11.9/feishu-tool-aggregation.patch	-	-	-	-"
  "2026.11.10	b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc	4b2a5a25fbcab1c78d22ce03e931262b88f160c702d7f16aec98928eb8022008	51a0fc65db158f4ba2e71b67827758ef3e3fe772fff0ddd77803bfeda8a2538d	patches/2026.11.10/feishu-tool-aggregation.patch	-	-	-	-"
  "2026.11.12	b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc	4b2a5a25fbcab1c78d22ce03e931262b88f160c702d7f16aec98928eb8022008	51a0fc65db158f4ba2e71b67827758ef3e3fe772fff0ddd77803bfeda8a2538d	patches/2026.11.12/feishu-tool-aggregation.patch	-	-	-	-"
  "2026.11.13	fc492c8c6d931114832958dca857a7c95c2c9ae49384fafb4bf9cf042c67b327	26510bf2d28d68e626a4ac4750518122643415a4f86d71c5706b1d1858c3a1bc	6c5caadbe3d4b5b67a98a90bf226cbda6187d318228662362afdb8c092799e04	patches/2026.11.13/feishu-tool-aggregation.patch	cb2e5061d1215ce632b12136ae678966e490f4fed6847fc542ac133787728527	18c94a789d7c161e63549e66345c3c2a3e56d4476adb7c12b8ecb69d44e5ffcb	6123935d7eb80cf69c3194bf4f746e130bf77106b6b49d5da00d95be7539996c	patches/2026.11.13/channel.patch"
  "2026.12.1	edf7751f083494d54130cb2f0a8c53859e85bd0e28fa3348841cf599dbca2abf	20dac2495f5e3e3a2b4eb1aada58286637e65c2b5ed9d494d30783ddf13f826e	8661adf4afa31a67bf07dd405d28ca22b652dfa8f3a3df7e37b033848c55398d	patches/2026.12.1/feishu-tool-aggregation.patch	553a51b9493f22510ffa7d05ff187ce69c86878bd1a3c9aee620d44745395d78	8faceb4898ebbaa8fd6536cb0a7e15648846b61b9369ee94d4a1e5c6ea456875	6123935d7eb80cf69c3194bf4f746e130bf77106b6b49d5da00d95be7539996c	patches/2026.12.1/channel.patch"
  "2026.12.3	40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6	da2fdfdb2446c0a062cc140bb8325ba8b4f0fc0b22b7500097ac79f168587622	9ae1ec2ec69954e3168fb02859c14581e59ca8755d227e7a1c34e77b756f7b77	patches/2026.12.3/feishu-tool-aggregation.patch	c5abbbb12076e5b2a22ad5e08d36141bc3c77f80790929d480cf570bedf60abb	bd1f398152a072135768f0cc62356fdb5e322601a3752ab8435955e07948fe49	6123935d7eb80cf69c3194bf4f746e130bf77106b6b49d5da00d95be7539996c	patches/2026.12.3/channel.patch"
  "2026.12.4	40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6	da2fdfdb2446c0a062cc140bb8325ba8b4f0fc0b22b7500097ac79f168587622	9ae1ec2ec69954e3168fb02859c14581e59ca8755d227e7a1c34e77b756f7b77	patches/2026.12.4/feishu-tool-aggregation.patch	c5abbbb12076e5b2a22ad5e08d36141bc3c77f80790929d480cf570bedf60abb	bd1f398152a072135768f0cc62356fdb5e322601a3752ab8435955e07948fe49	6123935d7eb80cf69c3194bf4f746e130bf77106b6b49d5da00d95be7539996c	patches/2026.12.4/channel.patch"
  "2026.12.5	f7b7a4e088c0ed9678281655c9ac6939dfa202ccdb4b2f7a82a116687160a972	b04bb8970f311a7f9cab606b28d83217488a3290f8d63d36d6cb8b3d9345bc1f	9562d4bd87b250bb0a2f6a3d5cf1a28d9a8fa8b054a5cc0ef02969a87bf3cd4d	patches/2026.12.5/feishu-tool-aggregation.patch	45eee7f09b95ee346a2f42643638998d8d06c1c6ce6beb8af435330887d08e77	dfdc698e35d572fe17cf775b8798a1a599874518122261a9ca95c825fb488bc0	6123935d7eb80cf69c3194bf4f746e130bf77106b6b49d5da00d95be7539996c	patches/2026.12.5/channel.patch"
  "2026.12.6	ef377fc23399b307d57e4857a7c7710409a62772ad8886dc45676666bda0671e	ab38b9a766ea2b52c63a52e23775c2903e432819faaa789d545c09dc8035f1d3	8c9bafb5cf3b6c273874c8dda80fdbc5daed6f3b377455aa0e887548ccc4d446	patches/2026.12.6/feishu-tool-aggregation.patch	5888794d3e49e605aad1b9c35bf7e72b5c945f0e4dcd11cae628d9d570bba60d	06f02d68e8f04023e6173658347ac223fc33e809c5bbc5339f6edd818b36aee8	24da58f6bb6bc18f36e20e4feefa0000c34501f9a40225992fe6569f0ec30ea3	patches/2026.12.6/channel.patch"
  "2026.12.7	cf423ac5003f8af67e35dc996b0b32ec6d05e9b1b1a01c87a0841c3c8f5d29b0	2e2aa1469554f72c1f43b6ca478646ebe164543042d535164da64d59df37125c	3b5e865002b5398110aeeb83a8e3ae1939c1c76c0b353b251262f05a1859e810	patches/2026.12.7/feishu-tool-aggregation.patch	25322483e98b380fc14e563abff8c8d6a5de951402a01941836657e743a53865	accf2b92f3b749a2fb8834c66a7e761ad72f2363957cd20069cf9ea0efa5ea9f	0d168da014d363cc6f46ee0e3972067c9dc1e29cc0fbbfc39d9974674841e3c3	patches/2026.12.7/channel.patch"
  "2026.12.10	ce27ba40f42d2e868cd0bdec16ed3940dc3432badfb9700c17cccba3fa900709	12447487d5c3c65d5558b8d6494049b212facb45fefb740ad171e175960a59e6	76d1c697da02738745d276ec4f11620ebe56e44b3decd30e36b262f867789c7e	patches/2026.12.10/feishu-tool-aggregation.patch	77c009eb8ce0502de8300962a8b5db2b57f537af32d1b15c639bbcdda7373aab	357f18c8d510e33793dca1008e94ee1a4ba0af90e77e531ce0febdf5684b4dd1	0d168da014d363cc6f46ee0e3972067c9dc1e29cc0fbbfc39d9974674841e3c3	patches/2026.12.10/channel.patch"
  "2026.12.12	88472966d80142df786f13d2a0eb076b23169f366f471261d8a6b4dccaf6750a	4af8bad374cb8af7a8b2f732ef81b0bac98f2508da73dfa8bfa818833c13e041	bc531dd7ae328eff8e6b34ae807c83b2ddf3384aac8cf612e31398855a3fd8b6	patches/2026.12.12/feishu-tool-aggregation.patch	becb90667303ed49d2a0fe32f6acad634f7d9aa1c2336ab3593b8d6b4c73fe53	65e86e054dd898b2cc71b099c5c5570d028ab0f8b647adf19a7f79d58f85b064	0d168da014d363cc6f46ee0e3972067c9dc1e29cc0fbbfc39d9974674841e3c3	patches/2026.12.12/channel.patch"
  "2026.12.13	f4f9335649f30377d6a6f45ace85b9703683c0ff6009e197ec8441a8a4797000	bd7e668f8134bea237f789ffdc5b0ed8cbd2302120a1d587abcc8ab64a4bb451	bc531dd7ae328eff8e6b34ae807c83b2ddf3384aac8cf612e31398855a3fd8b6	patches/2026.12.13/feishu-tool-aggregation.patch	4071b2003d8df548d4863ff72f96a0668cef685fd7c93039116095a696c50817	a9ccf8c899d9753cbdc0faf8fa8351c1e7011de591d994276a19f76e94ee5d7b	a622550e73ced6f2a250abda7fe3aafd2fc3ea84805c3ff4f90685e1c2c423c4	patches/2026.12.13/channel.patch"
  "2026.12.15	b083e4b21c5a44e29e71d26a47dd11569162e8487def73b27259a43b1a990a05	4829fe77f6e61a2654a3fb048c770240b785472d3cf1788751a2013ec0d33671	2bc3e5d5fb42bdb94374fa700f5467b3afab20d1d59685053b6d3d4b0ba33c7b	patches/2026.12.15/feishu-tool-aggregation.patch	71f1bc79679de8c733ac85c887b31f9ffec532b8874b848bd9203ed1bc5f1ff5	420a049932fd923be5c4d36754190d90613d92d3bfb15fb2dc5e1114801222d3	cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3	patches/2026.12.15/channel.patch"
  "2026.12.16	2a90c5e4286ba98792fcac9b9caa4865df2432fe67d36e95af1308ba8f22f26b	482f3468baa17cc43314f5e8ed7a9ec510b48f3b5412dbe8ce0ba7352d135c3e	2bc3e5d5fb42bdb94374fa700f5467b3afab20d1d59685053b6d3d4b0ba33c7b	patches/2026.12.16/feishu-tool-aggregation.patch	46932f3ce2d20d77f45a7865345005d5d042b9e335ea190e7ace0575e79e3226	9d628e466a45eba19bda74ecebae365202421f9487d348584dfc213d16494ee4	cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3	patches/2026.12.16/channel.patch"
  "2026.12.17	8fd7ba0751a00db814cf9c9ebed80a1deff70dcf680da2839f0e484dfa33bd39	bf3e9ce209e3104998c2faa8aff922effa2c6eb2b45421b6e139d658c604f82a	2bc3e5d5fb42bdb94374fa700f5467b3afab20d1d59685053b6d3d4b0ba33c7b	patches/2026.12.17/feishu-tool-aggregation.patch	0d98a6afdb4c189f0f6e4b14e567d3d2ef43a4100d245b5a7bf23531c094fb23	bfb453425795d0e461eb22af9fdd7e3d02373ce321b4ed9ac64f5ded7812bb4b	cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3	patches/2026.12.17/channel.patch"
  "2026.12.18	4f88e6c6307612eb78d46ea24a704be1b8859875bbd8114e8157568444a35f7d	0e288c2bf353d9bc7b362e8b36f7357ac8a1034f30864e672bfdf798cad3e1b7	12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3	patches/2026.12.18/feishu-tool-aggregation.patch	33ad233af759e27217fcbb993c27f3653e088e05b61365ff8e90d9b4fba93a00	511585bb050d819957d5bd9a5a3c9798a0c5882e131d73bf6450caf986a1c3ec	cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3	patches/2026.12.18/channel.patch"
  "2026.12.19	df8cd26dd1c85d3a6ec7edb0cc2412373a4bede965a001a57cbe66e6cd0b38c8	7447d295760f3ccbfcaaa6f40b8307a089c350e9bcc51ccb81010511a961d12b	12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3	patches/2026.12.19/feishu-tool-aggregation.patch	377c2a845fdf3d0b81c8226ac3e4a441c3fa671dd74db60bd853eed0ea96fd62	0966b433f7b4c14397da2a8763dc91ef25cfc3f8d5efff713cb9bb3bbbad492f	cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3	patches/2026.12.19/channel.patch"
  "2026.12.20	b5b9dfb4aaa932a98dddf94d13e53149ba0f3749ab486f1540a074211d4d2a53	ab722d914a4fb81c4ebaae1f522488ad5c04068ae69d77a16b8c010227b2c1d7	12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3	patches/2026.12.20/feishu-tool-aggregation.patch	68cd8ac9fecfe5608aba2c04f008656c53a11bb090b1dde50f149c559da014aa	090092a5fe016e92a31fd9ac45164e9cca507d4cab8c2f1c81ae0ec946313fe5	cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3	patches/2026.12.20/channel.patch"
  "2026.12.21	27c502e2669e6e70ec8b01e17dff5f46071efd51e2b9b602655e6eb232b7cb74	593478a43af234aa957f31e70c2bcad47a24d7dd57a9af2ddf53d9d827dd713f	12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3	patches/2026.12.21/feishu-tool-aggregation.patch	e83de3c9edcb42423e46dcb213c833ef2d5680087ad8341533e0a4d83760565d	3e354e3944da712185d91a3c84d18ddce803b319cc297f28b3705e3f5ed202cb	cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3	patches/2026.12.21/channel.patch"
  "2026.12.22	eb0869b7d8bc6172557a177cd77ab56aea81ae9eaae31c65f42905f59051364f	c674a5adfa2d9a88d2a06afa890cb5df231ba15432afa2d50714120212fa69ef	071e33f372944b364fe488ff7ca94546f9cb478a1dcc600bfb8f1c408b05aa3e	patches/2026.12.22/feishu-tool-aggregation.patch	b0a38b9a671edb746c1a0664838220e167d898ac0f5779fa03b4397dbffefc5f	78cc9afbe022ba97437ae3ecbd60251f154f47a0cffdfecae8a1b3ff88b5c48b	ca8d5fd2843f386b7dfbdde3efe661ee067f8df4205d43e8afefcd10fa41bb32	patches/2026.12.22/channel.patch"
  "2026.12.24	6280379bc98a4cca22dfdb9efe9d7fb51217548f79055652e55b914384d8f59a	f813219378f67409215cfd30d32847277d1dd6b93dddcf4f7bd5b29b5b812fc1	60c3d7cb5d0410a0e1529d681a1618553fa499a60b23a3deefac02e73b681906	patches/2026.12.24/feishu-tool-aggregation.patch	7821e749b71fea4dd2ab24c9673e35d3ac5fe1aeadfb1bea89169a5d346448cf	49d633146a3ef18b3d5c11803de0d556483e8492d4bd37b7fcbe95495593bfc7	ca8d5fd2843f386b7dfbdde3efe661ee067f8df4205d43e8afefcd10fa41bb32	patches/2026.12.24/channel.patch"
  "2026.12.27	6280379bc98a4cca22dfdb9efe9d7fb51217548f79055652e55b914384d8f59a	f813219378f67409215cfd30d32847277d1dd6b93dddcf4f7bd5b29b5b812fc1	60c3d7cb5d0410a0e1529d681a1618553fa499a60b23a3deefac02e73b681906	patches/2026.12.27/feishu-tool-aggregation.patch	7821e749b71fea4dd2ab24c9673e35d3ac5fe1aeadfb1bea89169a5d346448cf	49d633146a3ef18b3d5c11803de0d556483e8492d4bd37b7fcbe95495593bfc7	ca8d5fd2843f386b7dfbdde3efe661ee067f8df4205d43e8afefcd10fa41bb32	patches/2026.12.27/channel.patch"
)
# END GENERATED VERSIONS
# BEGIN GENERATED UPGRADES
# from_sha -> "to_sha patch_sha patch_path"; regenerated by tools/finalize.py
UPGRADES=(
)
# END GENERATED UPGRADES
# BEGIN GENERATED KNOWN_PATCHED
# previous patched_sha -> "version"; lets the installer restore pristine from .monitor.backup-*.mjs
KNOWN_PATCHED=(
  "a5664b511b5004199dba5cbe777c12d7c39fc4c7a70e585fd81236646ecf7a84 2026.11.1"
  "7a3f761d3e777d3ea7c0f85fea0387071e2c93f1b6f1c12e7e02c63f5e190385 2026.11.1"
  "2472f7a1637391eeb07ba133c61d4acd190031ccf4c82a42551534216ded2864 2026.11.3"
  "4b9cd5df544d7b61117ea8aa92d7acaf5ae61fe958868dafc020bfb4ccacf8bd 2026.11.3"
  "9c88ab9bd55e443d38c6c7f6e5bcbe2c47b5847c459f37a768d00a01e1cb2032 2026.11.5"
  "1f8664856b41807d0cb6ea1e5fd723e8827f2671f6dd20d36cae1beba8511741 2026.11.5"
  "a8d6d9fab77b8ad8ab9545e14e38e9cc00a8ee5c4cfeb267639ea992c5c16781 2026.11.6"
  "26ec3d85305d4ef663a8e1eca21b0264d9c7066502cdd4036a0d3677b890bc70 2026.11.6"
  "343976b23d06fd98b08679cc8a9d3b04ecb4e4904312f0452b01cc33c007b0b1 2026.11.7"
  "767edd9c76009cb3637a19d1ca9a464228230d67a43a2f20311677c345711c7f 2026.11.7"
  "829b2491e276ddd9c914c77be8e4f528a3a76b6cb5204e170c7c8f6d83e5f527 2026.11.9"
  "5950060f43f4c3a2940c934992c500d182a5119495a23a658fbaa3744589c3bd 2026.11.9"
  "cf45c52209dd66abc4994eedef2d8b816702063b500a4af689fd9c96a326379f 2026.11.10"
  "3ba2f9c275eadd87cdafcf83f88f806bb61e14ece0ff8797395304a06d24ed2a 2026.11.10"
  "c7d2f94b6e964f474bd8aac9bcda26af1daa39d74abccefa0c88c4b7e603184a 2026.11.10"
  "90f6b9d8bf3244da903fe13529350e5d07f092424437554110e8099e35b3423b 2026.11.10"
  "fafe0a71102e815e921a538d5b815eeb1ec62905706a4a7b7e2ac7f30eb01b7f 2026.11.10"
  "2aacc800450556ff6ffa2f204c9157f369b4649b1cefc599431d0919c28a41f6 2026.11.10"
  "d40ad4e16ecd0f15312eb6d89a2803aa8e6f22708560e1e79b03be527c4c83df 2026.11.10"
  "1553e9c3af64aece2b0fb39f50793c40b83ea9a9345ca9d2dd3ec11612971772 2026.11.12"
  "29b9639d952d7c2fda4cf8a2aa88e28c6bb0d0b14abfc4c6cee61ee13a43af18 2026.11.12"
  "90e95e4925da0ecbfe0b226ba805ca307515c67f17f0a95acdddfdb6d81af81a 2026.11.12"
  "de622dc85af4bda699de4c8d5d31964388da541c5d61971a365308fcd3b378c6 2026.11.12"
  "f9a3dabbcf14a1d2368062dcc75e48840deca9e774e3f3eb43ddeb14e3017e68 2026.11.12"
  "a6414dccf83a901c464e0403be0749e935ae8fc4432ce0e0e679a6e3209d1cfd 2026.11.12"
  "a2bc2cb01b0ba24dc8a359926c5c784003083dad91910247b663a461df463d9b 2026.11.12"
  "35d5b59c72d028d513b04f3f9050b9e78922ed32afc02bd5f25ba6ac5c091c5a 2026.11.12"
  "c24e1f7828e999b5794ef8fe3d5672fbf3217bb9b6573e525fd25a91d20fc9c5 2026.11.13"
  "790684aeede85363552facdbc9cdd032f2e17b0b1055b630b956cae39ebde4d5 2026.11.13"
  "1d88b2a39b6d7de875e28038b33686fb76815e02b21317ad5fa087431b6676c1 2026.11.13"
  "80525353d118148eca1cdd2677ae518f41e8221480866c0a9c7ecbe8eddc720f 2026.11.13"
  "3d4515bae3c3164061f6cab069939a75afc9ffc3ee40a33b2e462b793b91a475 2026.11.13"
  "500a8f12033d62e8d57ec5b8a3460e7153366bb658dd5417917b851c34bf69c6 2026.11.13"
  "8fe618b60600fac13c16683da5ba6ad6d20b3063dae79f7de6ed1a9286bda2b6 2026.11.13"
  "35557dd58c8e892ede9b173c0da6898d90f1fd41a7b6d58738eb8e33603f2b51 2026.11.13"
  "fd7382d4a6550efc62ea054f9ad4425364c74a315aec45eff41bccb19b3317f9 2026.11.13"
  "5ce6e1cc63400b49da12e725c8cd29521600dda65da60370d636bcb44b7bb548 2026.11.13"
  "42d6eeff2298cc337cbdc9959f7541e540a2b6a9d20ce491b026727e709e39a7 2026.11.13"
  "c5a2def42b1f6f1738aff6ab1abfade257754f73ba66a070be996c845d3d0705 2026.11.13"
  "44fed6d80de388e4b8a43c8a8c359014c2cc42070774296f11f576eb73f5c5b8 2026.11.13"
  "38414a346e21e5668f59f460acf0dfe635a12f10a184832fd32f7f41e4a28c54 2026.12.1"
  "8a45cae5d27aeaf3d5861083d1953329f8b60e40d643d78959bb659af4d52fb8 2026.12.1"
  "065ea3ef33727e056f2fcf53a1e2a41c5669921bc22e09c0d1a88bd722bc9f3b 2026.12.1"
  "fc304403e84a32ee49daea47e97fc02aec5b4b8c7804c705e979d642a324f1f7 2026.12.1"
  "eab86f511548ed16d34464649a470e391727e5bc40034129bc429e24de43e2fa 2026.12.1"
  "3a03e6b6a5d2a62725e9d8b29f4ee72b4035f58292172bfd6770a9110fa3e0e1 2026.12.1"
  "c3e48c774467ca5cc973b2d68d34a3e6ce08d2996045cc794c98ef57264167f3 2026.12.1"
  "9ff89040f423c76815baf6fe7a12aa823aaac791564c68667497cf8ccf249779 2026.12.1"
  "089d352bb17387146771c44b6dd49d3870250b549e11848d3c1d0c1c96693af0 2026.12.1"
  "12af77d78b137dfe3289b1e65cc51d0f9b2557a336aee0cc279ea92d15858574 2026.12.4"
  "8c44b42bbeb07fb5a267f837b0a4286095aa6f4c6a0014093b82ee0d0e96ddd5 2026.12.4"
  "a25c26d7b0d58f378c57c37477aae31b7122c39c5c3d5c3346b83b3bb323c196 2026.12.4"
  "ed815e032929c2a433b57714abe6c86619dddfd3ffc61f0880151e11d049e56f 2026.12.4"
  "518bb75affe05e193677a81dfc6a31b3f438bb7014f63f4318ceb8769e1d0384 2026.12.5"
  "308234e3f75fc2c62fa28859584882a7c6f0abd6499edbf897b17401a3a9d49c 2026.12.5"
  "88b2d71466242d6d0ade024313100dcb61be5c53324f6a9986dd0581c06ff73d 2026.12.5"
  "0d13d2509bd99c7e74db5db4523a45e7a93cec6e50c1cb6b4a0fadbf9a22a96c 2026.12.5"
  "154051ba2eec34ccb18dd4844f5aba03d0a7c102d61801e34d51eab497f854a6 2026.12.6"
  "d45c4543f8a478ae446c64bbc7108aee0b8fd8e830d1484f3a71f928adc917e8 2026.12.6"
  "d4ecb25356a92f3b85b62fa53ea8c9da53d286bb1c8b54b8e49f5e9935aba5bd 2026.12.6"
  "0186491f9bfaaeaee016b89f522ee0460ee0f5c77c4c7ee74bba533d6ce96d43 2026.12.6"
  "beb265387d1cdd045a8967ef360a157e8addc78f761b147521f737129c78d3d2 2026.12.7"
  "04805f04ecf49ce17f7ba06a132c717632efd7653c7286228c95be83b6052268 2026.12.7"
  "145e06b25e3db54b7617a3e6c4cb94e95d96a3b5dafc9e83c734be4fee1527b4 2026.12.7"
  "02fb13a294043064be67f4be23bf36d29a15cd83082477a25bf669a6099ab73b 2026.12.7"
  "367690efa1081275250864844dd3ce265ee365cc40e852b047967570dbf94107 2026.12.10"
  "7a10db8760c9ec579c8fcd5d8a7ec811a4effd422118811556d767047a0ccb3f 2026.12.10"
  "ec86e4854b91edcba9edb5c30e4699e49f9ef969f326704f4f67bc93dd236774 2026.12.10"
  "0cd6ee81a1b12611392f8cbfd87d43c4ee8483ec8cb5d46fc637d9210dbce310 2026.12.12"
  "4373b3bff0db10c0bdbd538a341ed905f8a77f231d573746c79d2498f2ce25ab 2026.12.12"
  "440dbfa3b88a6ea753263bd561bc0b827a8745b9f7474f99b851439578c38a44 2026.12.13"
  "21ec22345c71e96f0fdf6679320230c5c4d7f83a7b9c2f96167d35c9766e741c 2026.12.13"
  "29256a68779e25d48824ce4456c515c355abbcc3e06dbdc65bc1929102cd0dbe 2026.12.15"
  "e33403b2359e8a08913d4336fc6510ac724c0b4efa371ae938b5f9b4bf09d5c7 2026.12.15"
  "80959ba5f2d56218f2194ccb3afcd33b579a9ebbcd4e5be5b440834ea7ec8be5 2026.12.16"
  "bbabc5017bb28455fc4df7bc58233a795f94be58ccdba1f72c71ee20774be717 2026.12.16"
  "6d236844ea75903ff3374d7252dab347d0b73865981ce0d14046f9fbe3159c39 2026.12.17"
  "cf4abd22d4dbd7d56cbc10695294f92525cf5de5aa3d29effccf9f4ee9c5e65f 2026.12.17"
  "d944d8ffed5e25b2ca47637ef1c04c781208f01cad2edb28cc9f7b34b273684e 2026.12.18"
  "b5fbef5c60bd5598bbe1404cf8de94a1954db169baeb362a931a762f649ae817 2026.12.18"
  "6dc470541e4d17b5fff306730d1804940e443989bed1dccb2232ba0139e0107c 2026.12.24"
)
# END GENERATED KNOWN_PATCHED
# BEGIN GENERATED KNOWN_CHANNEL_PATCHED
# previous patched channel_*.mjs sha -> "version"; lets the installer rebuild it from .channel.backup-*.mjs
KNOWN_CHANNEL_PATCHED=(
  "c8ca508eae3cfd0a93e73014d9039362b43a5db9e5fd6a52e1585fa61b71ac74 2026.11.13"
  "e1bbaba0d5a5fb3c05968e0553f3bd421064a7d462474caf831fa5db6b6db204 2026.11.13"
  "cf05375d661e33c62169767532e40d3063b2595cbc1e5aea438d23c7a775cb37 2026.11.13"
  "cbeb3da81659313a14ee03ed7d52bb8b435b54667d051218db5cc4bfec5a03c3 2026.11.13"
  "43c110cd819fef007f13f73ff0964d62d45762849f937b1ced6050b5a6f7c382 2026.12.1"
  "65722611154b7940004e315b57d3aa49380cc2c7e92b5c85191308a3930d1e61 2026.12.1"
  "5192b517894dc886a481e1cd08821623e08d62facd4cb9bd79d45673e51305f5 2026.12.1"
  "57b05a0f06b33af6cd070e5a86ba1daae9ae0bb72f49b2465f80f068e77ce6b6 2026.12.1"
  "21850018f85569fe415a5985c638c9f938b02d8bd9130b30ec23184591b5f05c 2026.12.4"
  "e19b57cfd6416fba0610a41e51cc6c79d321cf853be88eddf0a27d3884d5a1c9 2026.12.5"
  "72192aa537179b20e901ee06a34ae0830b426e442d7558e825a8ba5d28eb98a3 2026.12.6"
  "e62c578b86147821fdc99c8dc25647e62d29a231cb0cb2bf226bb29ab2e59065 2026.12.7"
  "f12c11f60b4055e2121dfe6f3292070bdc9fc482693f524c6a6b3a7c92258573 2026.12.10"
  "569822ec4cad33090027f1a39febbd35bb79d74ab3cae88a4cee0c196e432373 2026.12.12"
  "1ab6e5dc5252a85e5c288d41a99607e404c1cf755c1dcaaf56d97d98879f21fb 2026.12.13"
  "637ba52f3e4ad06095870ba5313b8f71566ee0d6fb4ac0f0ce5b7ea0e6ab85a2 2026.12.15"
  "b0b782baf587a3f61ad04b7c95f88b37686242e6c2eb1959ac0fcdb61a75469d 2026.12.16"
  "81f5f8fbd0924e673e7ad77eca32246b09007a2b57b0e1bc3759b02348eaef71 2026.12.17"
  "22ba9ba2176e1efa16966014762d6af0a3d3b73b1b62b8a585db62c3c8539c7d 2026.12.18"
)
# END GENERATED KNOWN_CHANNEL_PATCHED

# ---- generated row parsing --------------------------------------------------
# Every VERSIONS row is TAB separated and carries exactly nine non-empty
# fields (a field that does not apply is the literal "-"):
#
#   1 version            2 pristine_sha      3 patched_sha       4 patch_sha
#   5 monitor_patch_rel  6 c_pristine_sha    7 c_patched_sha     8 c_patch_sha
#   9 channel_patch_rel
#
# Fields 5 and 9 are paths RELATIVE TO THE REPOSITORY ROOT and are joined with
# $HERE at run time. That is what makes a repository path containing spaces
# work: no path ever travels through a whitespace-splitting `read`.
P_VER=""; P_PRISTINE=""; P_PATCHED=""; P_PATCH_SHA=""; P_PATCH_REL=""
P_CPRISTINE=""; P_CPATCHED=""; P_CPATCH_SHA=""; P_CPATCH_REL=""
P_PATCH=""; P_CPATCH=""

parse_row() {
  local row="$1" f
  IFS="$TAB" read -r P_VER P_PRISTINE P_PATCHED P_PATCH_SHA P_PATCH_REL \
    P_CPRISTINE P_CPATCHED P_CPATCH_SHA P_CPATCH_REL <<<"$row" || true
  for f in "$P_VER" "$P_PRISTINE" "$P_PATCHED" "$P_PATCH_SHA" "$P_PATCH_REL" \
    "$P_CPRISTINE" "$P_CPATCHED" "$P_CPATCH_SHA" "$P_CPATCH_REL"; do
    if [ -z "$f" ]; then
      die_code "$EX_USAGE" "malformed VERSIONS row (expected 9 tab-separated fields): $row"
    fi
    case "$f" in
      *"$TAB"*) die_code "$EX_USAGE" "malformed VERSIONS row (more than 9 fields): $row" ;;
    esac
  done
}

resolve_row_paths() {
  P_PATCH="$HERE/$P_PATCH_REL"
  if [ "$P_CPATCH_REL" = "-" ]; then
    P_CPATCH="-"
  else
    P_CPATCH="$HERE/$P_CPATCH_REL"
  fi
}

# row_for_version <version>: load that build's row into P_*. Returns 1 when the
# version is not supported.
row_for_version() {
  local want="$1" row
  for row in "${VERSIONS[@]}"; do
    parse_row "$row"
    if [ "$P_VER" = "$want" ]; then
      resolve_row_paths
      return 0
    fi
  done
  return 1
}

# select_row <pristine|patched> <sha>: load the row whose pristine/patched hash
# is <sha>. Several versions may ship byte-identical bundles; that is only
# accepted when every field that decides what we write (patch + channel data)
# is identical, otherwise the build is ambiguous and we refuse to guess.
SEL_ROW=""
select_row() {
  local mode="$1" want="$2" row n=0 first="" a b
  SEL_ROW=""
  for row in "${VERSIONS[@]}"; do
    parse_row "$row"
    if [ "$mode" = "pristine" ]; then
      if [ "$P_PRISTINE" != "$want" ]; then continue; fi
    else
      if [ "$P_PATCHED" != "$want" ]; then continue; fi
    fi
    if [ -z "$first" ]; then
      first="$row"
    else
      # fields 3,4,6,7,8 = patched sha, patch sha and the channel triple; the patch
      # *paths* legitimately differ between builds that ship the same bytes.
      a="$(printf '%s' "$first" | cut -f3,4,6,7,8)"
      b="$(printf '%s' "$row" | cut -f3,4,6,7,8)"
      if [ "$a" != "$b" ]; then
        die_code "$EX_USAGE" "ambiguous build: sha256 $want matches several VERSIONS rows with different patch data ($first / $row)"
      fi
    fi
    SEL_ROW="$row"
    n=$((n + 1))
  done
  if [ "$n" -eq 0 ]; then return 1; fi
  parse_row "$SEL_ROW"
  resolve_row_paths
  return 0
}

is_pristine_sha() {
  local want="$1" row
  for row in "${VERSIONS[@]}"; do
    parse_row "$row"
    if [ "$P_PRISTINE" = "$want" ]; then return 0; fi
  done
  return 1
}

is_channel_pristine_sha() {
  local want="$1" row
  for row in "${VERSIONS[@]}"; do
    parse_row "$row"
    if [ "$P_CPRISTINE" = "$want" ]; then return 0; fi
  done
  return 1
}

# known_patched_version <sha>: print the build a previously patched bundle
# belongs to. KNOWN_PATCHED rows are "<sha> <version>" (no paths involved).
known_patched_version() {
  local want="$1" k sha ver
  if [ ${#KNOWN_PATCHED[@]} -eq 0 ]; then return 1; fi
  for k in "${KNOWN_PATCHED[@]}"; do
    sha="${k%% *}"
    ver="${k#* }"
    if [ "$k" = "$sha" ]; then continue; fi
    if [ "$sha" = "$want" ]; then printf '%s\n' "$ver"; return 0; fi
  done
  return 1
}

# known_channel_patched <sha> <version>: 0 when <sha> is a previous channel
# patch of that build.
known_channel_patched() {
  local want="$1" wantver="$2" k sha ver
  if [ ${#KNOWN_CHANNEL_PATCHED[@]} -eq 0 ]; then return 1; fi
  for k in "${KNOWN_CHANNEL_PATCHED[@]}"; do
    sha="${k%% *}"
    ver="${k#* }"
    if [ "$k" = "$sha" ]; then continue; fi
    if [ "$sha" = "$want" ] && [ "$ver" = "$wantver" ]; then return 0; fi
  done
  return 1
}

# upgrade_row_for_sha <sha>: load an UPGRADES row (TAB separated:
# from_sha, to_sha, patch_sha, patch_relpath) into U_*.
U_FROM=""; U_TO=""; U_PATCH_SHA=""; U_PATCH_REL=""; U_PATCH=""
upgrade_row_for_sha() {
  local want="$1" u f
  if [ ${#UPGRADES[@]} -eq 0 ]; then return 1; fi
  for u in "${UPGRADES[@]}"; do
    IFS="$TAB" read -r U_FROM U_TO U_PATCH_SHA U_PATCH_REL <<<"$u" || true
    for f in "$U_FROM" "$U_TO" "$U_PATCH_SHA" "$U_PATCH_REL"; do
      if [ -z "$f" ]; then
        die_code "$EX_USAGE" "malformed UPGRADES row (expected 4 tab-separated fields): $u"
      fi
    done
    if [ "$U_FROM" = "$want" ]; then
      U_PATCH="$HERE/$U_PATCH_REL"
      return 0
    fi
  done
  return 1
}

# ---- safe directory enumeration --------------------------------------------
# `for f in "$dir"/pattern` is NOT safe: a directory whose name contains
# [ ] * or ? is expanded as a pattern, so the installer would enumerate - and
# prune_backups would `rm -f` - files in a SIBLING directory. Everything below
# goes through find(1) with the directory passed as a plain argument.
# ENUM is filled by enumerate_in_dir.
ENUM=()
# enumerate_in_dir <dir> <prefix>: fill ENUM with the regular files of <dir> whose
# name starts with <prefix> and ends in .mjs.
#
# The directory is entered with `cd` and the pattern is built from a quoted prefix,
# so a directory name containing [ ] * or ? is never expanded as a pattern (that used
# to make the installer enumerate - and prune - files in a SIBLING directory). No
# process substitution is used: on MSYS bash a `local` variable of the caller is not
# visible inside `< <(...)`, which silently emptied every enumeration.
enumerate_in_dir() {
  local dir="$1" prefix="$2" f oldpwd
  ENUM=()
  [ -n "$dir" ] || return 0
  oldpwd="$PWD"
  cd -- "$dir" 2>/dev/null || return 0
  # The prefix is quoted and the directory is not part of the pattern, so neither a
  # directory name nor a prefix containing [ ] * ? can expand into another directory.
  for f in "$prefix"*.mjs; do
    [ -f "$f" ] || continue
    ENUM[${#ENUM[@]}]="$dir/$f"
  done
  cd -- "$oldpwd" 2>/dev/null || true
  return 0
}

BK=()
# list_backups <dir> <prefix>: fill BK with the "<prefix>*.mjs" files of <dir>,
# NEWEST FIRST. Ordering is by name, never by mtime: the names embed a UTC
# timestamp while the backups are created with `cp -p`, which preserves the
# source mtime and would make an old backup look new.
list_backups() {
  local dir="$1" prefix="$2" f
  BK=()
  enumerate_in_dir "$dir" "$prefix"
  for f in ${ENUM[@]+"${ENUM[@]}"}; do
    BK[${#BK[@]}]="$f"
  done
  sort_bk_desc
}

sort_bk_desc() {
  local n=${#BK[@]} i j tmp
  i=1
  while [ "$i" -lt "$n" ]; do
    tmp="${BK[$i]}"
    j=$((i - 1))
    while [ "$j" -ge 0 ] && [[ "${BK[$j]}" < "$tmp" ]]; do
      BK[$((j + 1))]="${BK[$j]}"
      j=$((j - 1))
    done
    BK[$((j + 1))]="$tmp"
    i=$((i + 1))
  done
}

# next_backup_path <dir> <prefix>: a unique, name-sortable backup path.
# The name embeds a UTC timestamp, nanoseconds where the platform has them and
# a per-second sequence number, so "newest first by name" stays correct for two
# runs inside the same second (a pid suffix is not monotonic).
next_backup_path() {
  local dir="$1" prefix="$2" base nano seq f
  base="$(date -u +%Y%m%dT%H%M%SZ)"
  nano="$(date -u +%N 2>/dev/null || printf '%s' '000000000')"
  case "$nano" in
    ''|*[!0-9]*) nano="000000000" ;;
  esac
  seq=0
  enumerate_in_dir "$dir" "$prefix$base"
  for f in ${ENUM[@]+"${ENUM[@]}"}; do
    seq=$((seq + 1))
  done
  printf '%s\n' "$dir/$prefix$base.$nano.$(printf '%03d' "$seq").mjs"
}

# find_pristine_backup <pristine_sha> <dir>: print the newest matching
# .monitor.backup-*.mjs.
find_pristine_backup() {
  local want="$1" dir="$2" b sha
  list_backups "$dir" ".monitor.backup-"
  if [ ${#BK[@]} -eq 0 ]; then return 1; fi
  for b in "${BK[@]}"; do
    sha="$(sum "$b" 2>/dev/null || true)"
    if [ -n "$sha" ] && [ "$sha" = "$want" ]; then printf '%s\n' "$b"; return 0; fi
  done
  return 1
}

# channel_pristine_backup <dir> <pristine_sha>: newest matching
# .channel.backup-*.mjs.
channel_pristine_backup() {
  local dir="$1" want="$2" b sha
  list_backups "$dir" ".channel.backup-"
  if [ ${#BK[@]} -eq 0 ]; then return 1; fi
  for b in "${BK[@]}"; do
    sha="$(sum "$b" 2>/dev/null || true)"
    if [ -n "$sha" ] && [ "$sha" = "$want" ]; then printf '%s\n' "$b"; return 0; fi
  done
  return 1
}

# prune_backups <dir> [target_pristine_sha]: keep the newest $KEEP_BACKUPS
# copies AND the newest copy of EVERY distinct pristine hash of any supported
# build - each of them is both a rollback source and the rebase source of a
# later run, so a cross-version rebase must never eat one. Files that cannot be
# hashed are never deleted.
prune_backups() {
  local dir="$1" want_target="$2" count=0 b sha kept=" "
  list_backups "$dir" ".monitor.backup-"
  if [ ${#BK[@]} -eq 0 ]; then return 0; fi
  for b in "${BK[@]}"; do
    count=$((count + 1))
    sha="$(sum "$b" 2>/dev/null || true)"
    if [ -z "$sha" ]; then continue; fi
    if [ "$count" -le "$KEEP_BACKUPS" ]; then
      if is_pristine_sha "$sha"; then kept="$kept$sha "; fi
      continue
    fi
    if is_pristine_sha "$sha"; then
      case "$kept" in
        *" $sha "*) ;;
        *) kept="$kept$sha "; out "kept pristine backup: $b"; continue ;;
      esac
    fi
    if rm -f "$b" 2>/dev/null; then out "pruned backup: $b"; fi
  done
  return 0
}

# prune_channel_backups <dir> [c_pristine]: same policy for the channel bundle.
prune_channel_backups() {
  local dir="$1" want_target="$2" count=0 b sha kept=" "
  list_backups "$dir" ".channel.backup-"
  if [ ${#BK[@]} -eq 0 ]; then return 0; fi
  for b in "${BK[@]}"; do
    count=$((count + 1))
    sha="$(sum "$b" 2>/dev/null || true)"
    if [ -z "$sha" ]; then continue; fi
    if [ "$count" -le "$KEEP_BACKUPS" ]; then
      if is_channel_pristine_sha "$sha"; then kept="$kept$sha "; fi
      continue
    fi
    if is_channel_pristine_sha "$sha"; then
      case "$kept" in
        *" $sha "*) ;;
        *) kept="$kept$sha "; out "kept pristine channel backup: $b"; continue ;;
      esac
    fi
    if rm -f "$b" 2>/dev/null; then out "pruned channel backup: $b"; fi
  done
  return 0
}

# ---- temporary files --------------------------------------------------------
TMPFILES=()
register_tmp() {
  TMPFILES[${#TMPFILES[@]}]="$1"
}

# ---- permissions ------------------------------------------------------------
# mktemp creates 0600 files and `mv` keeps that mode, so the mode/owner of the
# live bundle are captured before the replace and re-applied to the staged file.
PERMS=""; OWNER=""
capture_perms() {
  local f="$1"
  PERMS=""; OWNER=""
  if command -v stat >/dev/null 2>&1; then
    PERMS="$(stat -c '%a' "$f" 2>/dev/null || stat -f '%Lp' "$f" 2>/dev/null || true)"
    OWNER="$(stat -c '%u:%g' "$f" 2>/dev/null || stat -f '%u:%g' "$f" 2>/dev/null || true)"
  fi
}

apply_perms() {
  local f="$1"
  if [ -n "$PERMS" ]; then chmod "$PERMS" "$f" 2>/dev/null || true; fi
  if [ -n "$OWNER" ] && [ "$(id -u 2>/dev/null || printf '%s' 1)" = "0" ]; then
    chown "$OWNER" "$f" 2>/dev/null || true
  fi
  return 0
}

# ---- patch invocation -------------------------------------------------------
PATCH_FLAGS=()
probe_patch_flags() {
  local help
  PATCH_FLAGS=()
  help="$(patch --help 2>&1 || true)"
  case "$help" in
    *--no-backup-if-mismatch*) PATCH_FLAGS=(--no-backup-if-mismatch) ;;
  esac
}

# run_patch <file> <patch>: -f keeps patch from prompting on stdin (our stdin
# is the patch file). A patch applied with an offset still produces the
# expected bytes, so the .orig/.rej leftovers are always removed by the caller.
run_patch() {
  local f="$1" p="$2"
  if [ ${#PATCH_FLAGS[@]} -gt 0 ]; then
    patch -f "${PATCH_FLAGS[@]}" -p0 "$f" < "$p"
  else
    patch -f -p0 "$f" < "$p"
  fi
}

# verify_patch_file <path> <expected_sha> <label> <exit_code>
verify_patch_file() {
  local p="$1" want="$2" label="$3" code="$4" got
  if [ ! -f "$p" ]; then
    die_code "$code" "$label patch file missing: $p"
  fi
  got="$(sum "$p" 2>/dev/null || true)"
  if [ -z "$got" ]; then
    die_code "$code" "could not hash the $label patch file: $p"
  fi
  if [ "$got" != "$want" ]; then
    die_code "$code" "$label patch file hash mismatch (expected $want, got $got)"
  fi
}

# stage_copy <src> <dest> <expected_sha> <label> <exit_code>
# The caller commits only after every requested file has been staged and verified.
STAGED=""
stage_copy() {
  local src="$1" dest="$2" want="$3" label="$4" code="$5" got
  STAGED="$(mktemp "$(dirname "$dest")/.rollback.XXXXXX")" || die_code "$code" "could not create a temp file next to $dest"
  register_tmp "$STAGED"
  if ! cp -p "$src" "$STAGED"; then
    die_code "$code" "could not stage $src; live files were not modified"
  fi
  got="$(sum "$STAGED" 2>/dev/null || true)"
  if [ "$got" != "$want" ]; then
    die_code "$code" "staged $label hash mismatch (got ${got:-unreadable}, expected $want); live files were not modified"
  fi
  capture_perms "$dest"
  apply_perms "$STAGED"
}

# Keep verified pre-transaction copies until the whole commit succeeds. Persistent
# backups survive even when compensation fails or the process is interrupted.
TX_M_TMP=""; TX_C_TMP=""; TX_M_BAK=""; TX_C_BAK=""
TX_M_SHA=""; TX_C_SHA=""; TX_M_WANT=""; TX_C_WANT=""
TX_M_TOUCHED=0; TX_C_TOUCHED=0; TX_ACTIVE=0
backup_live() {
  local dest="$1" prefix="$2" want="$3" code="$4"
  SAVED="$(next_backup_path "$(dirname "$dest")" "$prefix")"
  if ! cp -p "$dest" "$SAVED" || [ "$(sum "$SAVED" 2>/dev/null || true)" != "$want" ]; then
    die_code "$code" "could not create a verified backup of $dest (backup: $SAVED); live files were not modified"
  fi
  out "backup: $SAVED"
}

# Recovery never exits early. Report actual live and backup hashes for both files
# even if an I/O failure also prevents restoring one of them.
recover_one() {
  local dest="$1" bak="$2" want="$3" tmp
  [ "$(sum "$dest" 2>/dev/null || true)" != "$want" ] || return 0
  tmp="$(mktemp "$(dirname "$dest")/.recover.XXXXXX")" || return 1
  register_tmp "$tmp"
  cp -p "$bak" "$tmp" || return 1
  [ "$(sum "$tmp" 2>/dev/null || true)" = "$want" ] || return 1
  mv -f "$tmp" "$dest" || return 1
  [ "$(sum "$dest" 2>/dev/null || true)" = "$want" ]
}
recover_transaction() {
  local failed=0
  TX_ACTIVE=0
  if [ "$TX_C_TOUCHED" = "1" ]; then
    recover_one "$C_FILE" "$TX_C_BAK" "$TX_C_SHA" || failed=1
  fi
  if [ "$TX_M_TOUCHED" = "1" ]; then
    recover_one "$TARGET" "$TX_M_BAK" "$TX_M_SHA" || failed=1
  fi
  if [ "$(sum "$TARGET" 2>/dev/null || true)" != "$TX_M_SHA" ]; then failed=1; fi
  if [ "$C_HAS" = "1" ] && [ "$(sum "$C_FILE" 2>/dev/null || true)" != "$TX_C_SHA" ]; then failed=1; fi
  if [ "$failed" = "0" ]; then err "recovery=restored"; else err "recovery=incomplete; do not restart the gateway"; fi
  err "recovery monitor target=$TARGET sha256=$(sum "$TARGET" 2>/dev/null || printf '%s' unreadable) expected_sha256=$TX_M_SHA backup=${TX_M_BAK:-none} backup_sha256=$(sum "${TX_M_BAK:-}" 2>/dev/null || printf '%s' unavailable)"
  if [ "$C_HAS" = "1" ]; then
    err "recovery channel target=$C_FILE sha256=$(sum "$C_FILE" 2>/dev/null || printf '%s' unreadable) expected_sha256=$TX_C_SHA backup=${TX_C_BAK:-none} backup_sha256=$(sum "${TX_C_BAK:-}" 2>/dev/null || printf '%s' unavailable)"
  fi
  err "transaction failed; gateway was not restarted"
}
commit_transaction() {
  local mcode="$1" ccode="$2" failure="" code="$1"
  # Refuse drift before either replacement. Also check the channel again after
  # the monitor rename, since two file renames are not a single atomic operation.
  if [ "$(sum "$TARGET" 2>/dev/null || true)" != "$TX_M_SHA" ]; then
    die_code "$mcode" "monitor changed before commit; live files were not modified by this transaction"
  fi
  if [ "$C_HAS" = "1" ] && [ "$(sum "$C_FILE" 2>/dev/null || true)" != "$TX_C_SHA" ]; then
    die_code "$ccode" "channel changed before commit; live files were not modified by this transaction"
  fi
  TX_ACTIVE=1
  if [ -n "$TX_M_TMP" ]; then
    TX_M_TOUCHED=1
    if ! mv -f "$TX_M_TMP" "$TARGET" || [ "$(sum "$TARGET" 2>/dev/null || true)" != "$TX_M_WANT" ]; then
      failure="could not replace and verify monitor bundle"
    fi
  fi
  if [ -z "$failure" ] && [ "$C_HAS" = "1" ] && [ "$(sum "$C_FILE" 2>/dev/null || true)" != "$TX_C_SHA" ]; then
    failure="channel changed during commit"; code="$ccode"
  fi
  if [ -z "$failure" ] && [ -n "$TX_C_TMP" ]; then
    TX_C_TOUCHED=1
    if ! mv -f "$TX_C_TMP" "$C_FILE" || [ "$(sum "$C_FILE" 2>/dev/null || true)" != "$TX_C_WANT" ]; then
      failure="could not replace and verify channel bundle"; code="$ccode"
    fi
  fi
  if [ -z "$failure" ] && [ -n "$TX_M_TMP" ] && [ "$(sum "$TARGET" 2>/dev/null || true)" != "$TX_M_WANT" ]; then
    failure="monitor hash changed during commit"; code="$mcode"
  fi
  if [ -n "$failure" ]; then
    err "error: $failure"
    recover_transaction
    exit "$code"
  fi
  TX_ACTIVE=0
}

# ---- optional second target: the outbound channel bundle -------------------
# Some builds also need the module that owns the outbound adapter (the file that
# decides card vs rich-text for agent-initiated sends). Those versions carry four
# extra VERSIONS fields; "-" means the build has no channel patch.
C_HAS=0; C_FILE=""; C_STATE="none"; C_SHA=""; C_SRC=""
C_PRISTINE=""; C_PATCHED=""; C_PATCH_SHA=""; C_PATCH=""

# Hash-identified supported monitors use one static channel import per line.
# Accept that exact bundled form, including single quotes. Fail closed when it
# cannot identify a unique local import. No directory scan or hash preference
# may redirect a write to a review copy that the monitor does not import.
pick_channel_file() {
  local dir="$1" line path="" found="" re
  C_FILE=""; C_CANDIDATES=""
  re="^[[:space:]]*import[[:space:]]+.*[[:space:]]from[[:space:]]+[\"'](\./channel-[A-Za-z0-9_-]+\.mjs)[\"'][[:space:]]*;[[:space:]]*$"
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%$'\r'}"
    if [[ "$line" =~ $re ]]; then
      path="${BASH_REMATCH[1]}"
      if [ -n "$found" ] && [ "$found" != "$path" ]; then
        C_CANDIDATES="ambiguous-static-imports=$found,$path"
        return 1
      fi
      found="$path"
    fi
  done < "$TARGET"
  if [ -z "$found" ]; then C_CANDIDATES="static-channel-import=missing"; return 1; fi
  C_FILE="$dir/${found#./}"
  C_CANDIDATES="static-import=$found"
  [ -f "$C_FILE" ]
}

C_VER=""; C_CANDIDATES=""
# channel_inspect <version>: READ-ONLY. Determines what the channel bundle next
# to the target looks like and what applying would do.
#   C_STATE = none | missing | pristine | patched | outdated | outdated-nobackup | unknown
channel_inspect() {
  local ver="$1"
  C_HAS=0; C_FILE=""; C_STATE="none"; C_SHA=""; C_SRC=""; C_CANDIDATES=""
  C_VER="$ver"
  if ! row_for_version "$ver"; then return 0; fi
  if [ "$P_CPRISTINE" = "-" ] || [ "$P_CPATCH" = "-" ]; then
    C_STATE="none"
    return 0
  fi
  C_HAS=1
  C_PRISTINE="$P_CPRISTINE"; C_PATCHED="$P_CPATCHED"
  C_PATCH_SHA="$P_CPATCH_SHA"; C_PATCH="$P_CPATCH"
  if ! pick_channel_file "$(dirname "$TARGET")"; then
    C_STATE="missing"
    return 0
  fi
  C_SHA="$(sum "$C_FILE" 2>/dev/null || true)"
  if [ -z "$C_SHA" ]; then C_STATE="unknown"; return 0; fi
  if [ "$C_SHA" = "$C_PATCHED" ]; then C_STATE="patched"; return 0; fi
  if [ "$C_SHA" = "$C_PRISTINE" ]; then C_STATE="pristine"; return 0; fi
  if known_channel_patched "$C_SHA" "$ver"; then
    C_SRC="$(channel_pristine_backup "$(dirname "$C_FILE")" "$C_PRISTINE" || true)"
    if [ -n "$C_SRC" ]; then C_STATE="outdated"; else C_STATE="outdated-nobackup"; fi
    return 0
  fi
  C_STATE="unknown"
  return 0
}

# channel_report: print the machine-readable channel line for --check/--dry-run.
channel_report() {
  local ver="$1"
  case "$C_STATE" in
    none) out "channel=none version=$ver" ;;
    missing) out "channel=missing version=$ver target=$C_FILE reason=$C_CANDIDATES" ;;
    pristine) out "channel=pristine version=$ver target=$C_FILE" ;;
    patched) out "channel=patched version=$ver target=$C_FILE" ;;
    outdated) out "channel=patched version=$ver outdated=true pristine_backup=$C_SRC target=$C_FILE" ;;
    outdated-nobackup) out "channel=patched version=$ver outdated=true pristine_backup=missing target=$C_FILE" ;;
    unknown) err "channel=unknown version=$ver sha256=${C_SHA:-unreadable} expected_pristine=$C_PRISTINE candidates=$C_CANDIDATES" ;;
  esac
}

# channel_preflight <version>: read-only gate used BEFORE anything is written.
# Any failure here aborts with exit 4 while the monitor and its backups are
# still untouched.
channel_preflight() {
  local ver="$1"
  channel_inspect "$ver"
  case "$C_STATE" in
    none|patched) return 0 ;;
    missing)
      err "error: build $ver needs a uniquely identified existing static channel import in $TARGET ($C_CANDIDATES)."
      err "  reinstall @openclaw/feishu $ver (it restores dist/ as pristine), then re-run this installer."
      die_code "$EX_CHANNEL" "channel pre-flight failed; nothing was modified"
      ;;
    unknown)
      err "error: the channel bundle next to $TARGET is not a supported $ver build (sha256 ${C_SHA:-unreadable}, expected $C_PRISTINE)."
      err "  candidates: $C_CANDIDATES"
      die_code "$EX_CHANNEL" "channel pre-flight failed; nothing was modified"
      ;;
    outdated-nobackup)
      err "error: $C_FILE carries an older channel patch and no pristine copy is left in $(dirname "$C_FILE")."
      err "  reinstall @openclaw/feishu $ver (it restores dist/ as pristine), then re-run this installer."
      die_code "$EX_CHANNEL" "channel pre-flight failed; nothing was modified"
      ;;
  esac
  # pristine / outdated: the patch file itself must be present and intact.
  if [ ! -f "$C_PATCH" ]; then
    err "error: channel patch file missing: $C_PATCH"
    die_code "$EX_CHANNEL" "channel pre-flight failed; nothing was modified"
  fi
  local got
  got="$(sum "$C_PATCH" 2>/dev/null || true)"
  if [ "$got" != "$C_PATCH_SHA" ]; then
    err "error: channel patch hash mismatch (expected $C_PATCH_SHA, got ${got:-unreadable})"
    die_code "$EX_CHANNEL" "channel pre-flight failed; nothing was modified"
  fi
  return 0
}

# Stage the channel before committing either live bundle.
channel_stage() {
  local ver="$1" dir from new old_file="$C_FILE" old_sha="$C_SHA"
  channel_inspect "$ver"
  if [ "$C_FILE" != "$old_file" ] || [ "$C_SHA" != "$old_sha" ]; then
    die_code "$EX_CHANNEL" "channel changed after pre-flight; live files were not modified"
  fi
  TX_C_SHA="$C_SHA"
  case "$C_STATE" in
    none) out "channel=none version=$ver"; return 0 ;;
    patched) out "channel=patched version=$ver target=$C_FILE"; return 0 ;;
    missing|unknown|outdated-nobackup)
      die_code "$EX_CHANNEL" "channel changed after pre-flight; live files were not modified" ;;
  esac
  dir="$(dirname "$C_FILE")"
  backup_live "$C_FILE" ".channel.backup-" "$C_SHA" "$EX_CHANNEL"
  TX_C_BAK="$SAVED"
  TX_C_TMP="$(mktemp "$dir/.channel.patch.XXXXXX")" || die_code "$EX_CHANNEL" "could not create a temp file in $dir"
  register_tmp "$TX_C_TMP"
  from="$C_FILE"
  if [ "$C_STATE" = "outdated" ]; then from="$C_SRC"; fi
  if ! cp -p "$from" "$TX_C_TMP" || ! run_patch "$TX_C_TMP" "$C_PATCH"; then
    die_code "$EX_CHANNEL" "channel staging failed; live files were not modified (backup: $TX_C_BAK)"
  fi
  new="$(sum "$TX_C_TMP" 2>/dev/null || true)"
  if [ "$new" != "$C_PATCHED" ]; then
    die_code "$EX_CHANNEL" "post-patch channel hash mismatch (got ${new:-unreadable}, expected $C_PATCHED); live files were not modified (backup: $TX_C_BAK)"
  fi
  capture_perms "$C_FILE"
  apply_perms "$TX_C_TMP"
  TX_C_WANT="$C_PATCHED"
}

channel_apply() {
  local ver="$1"
  TX_M_SHA="$CUR"
  channel_stage "$ver"
  commit_transaction "$EX_PATCH" "$EX_CHANNEL"
  if [ -n "$TX_C_TMP" ]; then
    out "channel patched OK: $C_FILE"
    out "channel sha256: $C_PATCHED"
    prune_channel_backups "$(dirname "$C_FILE")" "$C_PRISTINE"
  fi
}

# ---- rollback ---------------------------------------------------------------
# rollback_phase: put the pristine monitor bundle (and, when this build has one,
# the pristine channel bundle) back from the newest hash-matching backup. Every
# source is staged and verified before commit, with compensation on failure.
rollback_phase() {
  local ver="$1" pristine need_monitor=0 src="" need_channel=0 csrc=""
  if ! row_for_version "$ver"; then
    die_code "$EX_USAGE" "no pristine hash is known for build $ver"
  fi
  pristine="$P_PRISTINE"
  if [ "$CUR" != "$pristine" ]; then
    need_monitor=1
    src="$(find_pristine_backup "$pristine" "$DIR" || true)"
    if [ -z "$src" ]; then
      err "error: no pristine $ver backup (.monitor.backup-*.mjs with sha256 $pristine) was found in $DIR."
      err "  reinstall @openclaw/feishu $ver (it restores dist/ as pristine), then re-run this installer."
      die_code "$EX_NOBACKUP" "rollback is impossible; nothing was modified"
    fi
  fi
  channel_inspect "$ver"
  case "$C_STATE" in
    none|pristine) need_channel=0 ;;
    missing|unknown)
      err "error: rollback cannot identify a supported imported channel (state=$C_STATE target=$C_FILE sha256=${C_SHA:-unreadable} $C_CANDIDATES)."
      die_code "$EX_NOBACKUP" "rollback is impossible; nothing was modified"
      ;;
    patched)
      need_channel=1
      csrc="$(channel_pristine_backup "$(dirname "$C_FILE")" "$C_PRISTINE" || true)"
      if [ -z "$csrc" ]; then
        err "error: no pristine channel backup (.channel.backup-*.mjs with sha256 $C_PRISTINE) in $(dirname "$C_FILE")."
        die_code "$EX_NOBACKUP" "rollback is impossible; nothing was modified"
      fi
      ;;
    outdated|outdated-nobackup)
      need_channel=1
      csrc="$C_SRC"
      if [ -z "$csrc" ]; then
        err "error: no pristine channel backup (.channel.backup-*.mjs with sha256 $C_PRISTINE) in $(dirname "$C_FILE")."
        die_code "$EX_NOBACKUP" "rollback is impossible; nothing was modified"
      fi
      ;;
  esac
  TX_M_SHA="$CUR"; TX_C_SHA="$C_SHA"
  if [ "$need_monitor" = "1" ]; then
    backup_live "$TARGET" ".monitor.backup-" "$CUR" "$EX_NOBACKUP"
    TX_M_BAK="$SAVED"
    stage_copy "$src" "$TARGET" "$pristine" "monitor bundle" "$EX_NOBACKUP"
    TX_M_TMP="$STAGED"; TX_M_WANT="$pristine"
  fi
  if [ "$need_channel" = "1" ]; then
    backup_live "$C_FILE" ".channel.backup-" "$C_SHA" "$EX_NOBACKUP"
    TX_C_BAK="$SAVED"
    stage_copy "$csrc" "$C_FILE" "$C_PRISTINE" "channel bundle" "$EX_NOBACKUP"
    TX_C_TMP="$STAGED"; TX_C_WANT="$C_PRISTINE"
  fi
  commit_transaction "$EX_NOBACKUP" "$EX_NOBACKUP"
  if [ "$need_monitor" = "1" ]; then
    out "rolled back monitor: $TARGET"
    out "restored from: $src"
    out "sha256: $pristine"
  else
    out "already pristine (plugin build $ver; $TARGET)"
  fi
  if [ "$need_channel" = "1" ]; then
    out "rolled back channel: $C_FILE"
    out "restored from: $csrc"
    out "channel sha256: $C_PRISTINE"
  fi
  prune_backups "$DIR" "$pristine"
  if [ "$C_HAS" = "1" ]; then prune_channel_backups "$DIR" "$C_PRISTINE"; fi
  return 0
}

# ---- gateway restart --------------------------------------------------------
# Opt-in. On Linux the systemd user unit is restarted and HEALTH_URL is polled;
# on macOS launchctl is used when the job exists. Anything that is not a
# verified restart returns exit code 5 - the installer must never report
# success for a gateway it could not restart or could not probe.
probe_health() {
  local code=""
  if command -v curl >/dev/null 2>&1; then
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$HEALTH_URL" 2>/dev/null || true)"
  elif command -v wget >/dev/null 2>&1; then
    if wget -q -O /dev/null --timeout=5 "$HEALTH_URL" 2>/dev/null; then code="200"; else code="000"; fi
  else
    return 2
  fi
  if [ -z "$code" ]; then code="000"; fi
  printf '%s\n' "$code"
}

restart_gateway() {
  local os attempt code
  os="$(uname 2>/dev/null || printf '%s' unknown)"
  if [ "$os" = "Darwin" ]; then
    if ! command -v launchctl >/dev/null 2>&1; then
      err "restart not performed: launchctl is not available; run this yourself:"
      err "  launchctl kickstart -k gui/$(id -u)/$LAUNCHD_LABEL"
      return "$EX_RESTART"
    fi
    out "restarting the gateway: launchctl kickstart -k gui/$(id -u)/$LAUNCHD_LABEL"
    if ! launchctl kickstart -k "gui/$(id -u)/$LAUNCHD_LABEL" 2>/dev/null; then
      err "error: launchctl kickstart failed"
      return "$EX_RESTART"
    fi
  elif [ "$os" = "Linux" ]; then
    if ! command -v systemctl >/dev/null 2>&1; then
      err "restart not performed: systemctl is not available; restart $GATEWAY_UNIT yourself"
      return "$EX_RESTART"
    fi
    out "restarting the gateway: systemctl --user restart $GATEWAY_UNIT"
    if ! systemctl --user restart "$GATEWAY_UNIT" 2>/dev/null; then
      err "error: systemctl --user restart $GATEWAY_UNIT failed"
      return "$EX_RESTART"
    fi
  else
    err "restart not performed on $os; restart the gateway with your supervisor"
    return "$EX_RESTART"
  fi
  sleep "$RESTART_INITIAL_WAIT"
  attempt=1
  while [ "$attempt" -le "$RESTART_ATTEMPTS" ]; do
    code="$(probe_health || true)"
    if [ -z "$code" ]; then
      err "error: no health probe available (neither curl nor wget); cannot verify the restart"
      return "$EX_RESTART"
    fi
    out "restart_health_attempt=$attempt http=$code"
    if [ "$code" = "200" ]; then
      out "restart_health=200"
      return 0
    fi
    attempt=$((attempt + 1))
    if [ "$attempt" -le "$RESTART_ATTEMPTS" ]; then sleep "$RESTART_INTERVAL"; fi
  done
  out "restart_health=failed"
  return "$EX_RESTART"
}

# ---- argument parsing -------------------------------------------------------
MODE=""
MODE_SET=0
RESTART=0
POSITIONAL=()

set_mode() {
  local m="$1"
  if [ "$MODE_SET" = "1" ] && [ "$MODE" != "$m" ]; then
    die_code "$EX_USAGE" "conflicting options: --$MODE and --$m"
  fi
  MODE="$m"
  MODE_SET=1
}

print_version() {
  local last="${VERSIONS[${#VERSIONS[@]}-1]}"
  parse_row "$last"
  out "install.sh patch v${PATCH_VERSION} (${#VERSIONS[@]} supported builds, current ${P_VER})"
}

while [ $# -gt 0 ]; do
  case "$1" in
    --check) set_mode check; shift ;;
    --dry-run) set_mode dryrun; shift ;;
    --rollback) set_mode rollback; shift ;;
    --restart) RESTART=1; shift ;;
    -h|--help) usage; exit "$EX_OK" ;;
    --version) print_version; exit "$EX_OK" ;;
    --)
      shift
      while [ $# -gt 0 ]; do
        POSITIONAL[${#POSITIONAL[@]}]="$1"
        shift
      done
      ;;
    -*) die_code "$EX_USAGE" "unknown option: $1" ;;
    *) POSITIONAL[${#POSITIONAL[@]}]="$1"; shift ;;
  esac
done

if [ ${#POSITIONAL[@]} -gt 1 ]; then
  die_code "$EX_USAGE" "unexpected extra argument: ${POSITIONAL[1]} (only one target is accepted)"
fi
if [ ${#POSITIONAL[@]} -eq 0 ]; then
  usage
  exit "$EX_USAGE"
fi
if [ "$RESTART" = "1" ]; then
  if [ "$MODE" = "check" ] || [ "$MODE" = "dryrun" ]; then
    die_code "$EX_USAGE" "--restart cannot be combined with --check or --dry-run"
  fi
fi

TARGET="${POSITIONAL[0]}"
if [ ! -e "$TARGET" ]; then die_code "$EX_USAGE" "not a file: $TARGET"; fi
if [ ! -f "$TARGET" ]; then die_code "$EX_USAGE" "not a regular file: $TARGET"; fi

# A symlinked bundle must be patched through to the real file: `mv` would
# otherwise replace the link itself and leave the store copy untouched.
if [ -L "$TARGET" ]; then
  real=""
  real="$(readlink -f "$TARGET" 2>/dev/null || true)"
  if [ -z "$real" ] && command -v realpath >/dev/null 2>&1; then
    real="$(realpath "$TARGET" 2>/dev/null || true)"
  fi
  if [ -z "$real" ]; then
    for py in python3 python; do
      if ! command -v "$py" >/dev/null 2>&1; then continue; fi
      real="$("$py" -c 'import os,sys; print(os.path.realpath(sys.argv[1]))' "$TARGET" 2>/dev/null || true)"
      if [ -n "$real" ]; then break; fi
    done
  fi
  if [ -z "$real" ] || [ ! -f "$real" ]; then
    die_code "$EX_USAGE" "$TARGET is a symlink whose real path could not be resolved; pass the real file"
  fi
  out "note: $TARGET is a symlink; operating on the real file $real"
  TARGET="$real"
fi

DIR="$(dirname "$TARGET")"
LOCK="$DIR/.monitor-install.lock"
LOCK_OWNED=0

lock_write_owner() {
  printf '%s\n' "$$" > "$LOCK/pid" 2>/dev/null || true
  date +%s > "$LOCK/at" 2>/dev/null || true
}

# acquire_lock: mkdir-based lock. A lock directory that exists but has no pid/at
# file yet is a *starting* install, not a stale one: it is only reclaimed when it
# is also older than the staleness window (directory mtime), which closes the
# TOCTOU window between `mkdir` and writing pid/at.
#
# Reclaiming is atomic: the stale directory is RENAMED to a private name first
# and re-checked afterwards, so two installers that both see a stale lock can
# never delete each other's freshly acquired lock.
#
# A lock is reclaimed only when its owner pid is gone AND it is at least
# LOCK_STALE_SECONDS old.
acquire_lock() {
  local owner age now stale_min stale
  if mkdir "$LOCK" 2>/dev/null; then
    lock_write_owner
    LOCK_OWNED=1
    return 0
  fi
  owner="$(cat "$LOCK/pid" 2>/dev/null || true)"
  age="$(cat "$LOCK/at" 2>/dev/null || true)"
  now="$(date +%s)"
  case "$age" in
    ''|*[!0-9]*) age="" ;;
  esac
  if [ -n "$owner" ] && kill -0 "$owner" 2>/dev/null; then
    die_code "$EX_LOCK" "another install is in progress (pid $owner, lock: $LOCK)"
  fi
  stale_min=$((LOCK_STALE_SECONDS / 60))
  if [ -z "$owner" ] && [ -z "$age" ]; then
    if [ -z "$(find "$LOCK" -maxdepth 0 -mmin "+$stale_min" 2>/dev/null || true)" ]; then
      die_code "$EX_LOCK" "another install is starting (lock: $LOCK); retry in a moment"
    fi
  elif [ -n "$age" ]; then
    if [ $((now - age)) -lt "$LOCK_STALE_SECONDS" ]; then
      die_code "$EX_LOCK" "another install is in progress (lock: $LOCK, age $((now - age))s); remove it if no install is running"
    fi
  fi
  stale="$LOCK.stale.$$.$now"
  if [ -e "$stale" ]; then rm -rf "$stale" 2>/dev/null || true; fi
  if ! mv "$LOCK" "$stale" 2>/dev/null; then
    die_code "$EX_LOCK" "another install reclaimed the lock first (lock: $LOCK)"
  fi
  # Re-verify what we just took: never steal a lock from a live install.
  owner="$(cat "$stale/pid" 2>/dev/null || true)"
  if [ -n "$owner" ] && kill -0 "$owner" 2>/dev/null; then
    mv "$stale" "$LOCK" 2>/dev/null || true
    die_code "$EX_LOCK" "another install is in progress (pid $owner, lock: $LOCK)"
  fi
  rm -rf "$stale" 2>/dev/null || true
  mkdir "$LOCK" 2>/dev/null || die_code "$EX_LOCK" "could not acquire install lock: $LOCK"
  lock_write_owner
  LOCK_OWNED=1
  err "reclaimed a stale install lock ($LOCK)"
  return 0
}

cleanup() {
  local f owner
  if [ "$TX_ACTIVE" = "1" ]; then recover_transaction; fi
  if [ ${#TMPFILES[@]} -gt 0 ]; then
    for f in "${TMPFILES[@]}"; do
      rm -f "$f" "$f.rej" "$f.orig" 2>/dev/null || true
    done
  fi
  if [ "$LOCK_OWNED" = "1" ]; then
    owner="$(cat "$LOCK/pid" 2>/dev/null || true)"
    if [ "$owner" = "$$" ]; then
      rm -rf "$LOCK" 2>/dev/null || true
    fi
    LOCK_OWNED=0
  fi
  if [ "$OUT_WRITE_ERRORS" -gt 0 ]; then
    err "warning: $OUT_WRITE_ERRORS message(s) could not be written to stdout (closed pipe or full device)"
  fi
  if [ "$ERR_WRITE_ERRORS" -gt 0 ]; then
    printf 'warning: %s message(s) could not be written to stderr\n' "$ERR_WRITE_ERRORS" 2>/dev/null || true
  fi
  return 0
}
trap cleanup EXIT
trap 'cleanup; exit 130' INT
trap 'cleanup; exit 143' TERM

probe_patch_flags

CUR="$(sum "$TARGET")"

# ---- build detection --------------------------------------------------------
ACTION=""
VER=""
FROM_SHA=""
EXPECTED_PATCHED=""
EXPECTED_PATCH_SHA=""
PATCH=""
PRISTINE_BACKUP=""
PATCHED_VERSION=""
ROLLBACK_VER=""

if select_row patched "$CUR"; then
  PATCHED_VERSION="$P_VER"
  ROLLBACK_VER="$P_VER"
fi

if [ -z "$PATCHED_VERSION" ]; then
  if select_row pristine "$CUR"; then
    ACTION="pristine"
    VER="$P_VER"; ROLLBACK_VER="$P_VER"
    EXPECTED_PATCHED="$P_PATCHED"; EXPECTED_PATCH_SHA="$P_PATCH_SHA"; PATCH="$P_PATCH"
  elif upgrade_row_for_sha "$CUR"; then
    ACTION="upgrade"
    FROM_SHA="$U_FROM"
    EXPECTED_PATCHED="$U_TO"; EXPECTED_PATCH_SHA="$U_PATCH_SHA"; PATCH="$U_PATCH"
    VER="${U_PATCH_REL%/*}"; VER="${VER##*/}"; ROLLBACK_VER="$VER"
  else
    known_ver="$(known_patched_version "$CUR" || true)"
    if [ -n "$known_ver" ]; then
      if ! row_for_version "$known_ver"; then
        die_code "$EX_USAGE" "known patched build $CUR maps to unsupported version $known_ver"
      fi
      ACTION="rebase"
      FROM_SHA="$CUR"; VER="$known_ver"; ROLLBACK_VER="$known_ver"
      EXPECTED_PATCHED="$P_PATCHED"; EXPECTED_PATCH_SHA="$P_PATCH_SHA"; PATCH="$P_PATCH"
      PRISTINE_BACKUP="$(find_pristine_backup "$P_PRISTINE" "$DIR" || true)"
    fi
  fi
fi

if [ -z "$PATCHED_VERSION" ] && [ -z "$ACTION" ]; then
  if [ "$MODE" = "check" ]; then out "status=unknown sha256=$CUR target=$TARGET"; fi
  err "error: $TARGET does not match any known pristine, upgradable or previously patched plugin build."
  err "  actual sha256: $CUR"
  err "Known pristine builds:"
  for row in "${VERSIONS[@]}"; do
    parse_row "$row"
    err "  $P_VER  $P_PRISTINE"
  done
  if [ ${#UPGRADES[@]} -gt 0 ]; then
    err "Known upgradable builds:"
    for u in "${UPGRADES[@]}"; do
      IFS="$TAB" read -r U_FROM U_TO U_PATCH_SHA U_PATCH_REL <<<"$u" || true
      err "  $U_FROM -> ${U_PATCH_REL%/*}"
    done
  fi
  if [ ${#KNOWN_PATCHED[@]} -gt 0 ]; then
    err "Known previously patched builds (rebase from .monitor.backup-*.mjs):"
    for k in "${KNOWN_PATCHED[@]}"; do
      err "  ${k%% *} -> ${k#* }"
    done
  fi
  err "This patch targets specific builds; re-derive it for a new release."
  exit "$EX_USAGE"
fi

# ---- rollback ---------------------------------------------------------------
if [ "$MODE" = "rollback" ]; then
  if [ -z "$ROLLBACK_VER" ]; then
    die_code "$EX_USAGE" "$TARGET does not match any known pristine, upgradable or previously patched plugin build (actual sha256: $CUR)"
  fi
  # A rollback writes the same file an apply writes, so it takes the same lock.
  acquire_lock
  rollback_phase "$ROLLBACK_VER"
  out "Restart the gateway for the change to take effect."
  if [ "$RESTART" = "1" ]; then
    if ! restart_gateway; then exit "$EX_RESTART"; fi
  fi
  exit "$EX_OK"
fi

# ---- already patched --------------------------------------------------------
if [ -n "$PATCHED_VERSION" ]; then
  if [ "$MODE" = "check" ]; then out "status=patched version=$PATCHED_VERSION target=$TARGET"; fi
  if [ "$MODE" = "check" ] || [ "$MODE" = "dryrun" ]; then
    out "already patched (plugin build $PATCHED_VERSION; $TARGET)"
    # side-effect free: no lock, no channel write, no restart hint
    channel_inspect "$PATCHED_VERSION"
    channel_report "$PATCHED_VERSION"
    exit "$EX_OK"
  fi
  # Apply mode really patches the channel bundle, so it needs the same
  # lock/trap protection and the same restart hint as the main path: a channel
  # patch that is not followed by a gateway restart does not take effect.
  out "already patched (plugin build $PATCHED_VERSION; $TARGET)"
  channel_preflight "$PATCHED_VERSION"
  acquire_lock
  channel_apply "$PATCHED_VERSION"
  out "Restart the gateway for the change to take effect."
  if [ "$RESTART" = "1" ]; then
    if ! restart_gateway; then exit "$EX_RESTART"; fi
  fi
  exit "$EX_OK"
fi

# ---- patch file integrity ---------------------------------------------------
verify_patch_file "$PATCH" "$EXPECTED_PATCH_SHA" "monitor" "$EX_PATCH"

# ---- read-only modes --------------------------------------------------------
if [ "$MODE" = "check" ]; then
  case "$ACTION" in
    pristine) out "status=pristine version=$VER target=$TARGET" ;;
    upgrade) out "status=upgradable from=$FROM_SHA to_version=$VER target=$TARGET" ;;
    rebase)
      if [ -n "$PRISTINE_BACKUP" ]; then
        out "status=patched version=$VER outdated=true upgradable=true pristine_backup=$PRISTINE_BACKUP target=$TARGET"
      else
        out "status=patched version=$VER outdated=true upgradable=false pristine_backup=missing target=$TARGET"
      fi
      ;;
  esac
  channel_inspect "$VER"
  channel_report "$VER"
  exit "$EX_OK"
fi
if [ "$MODE" = "dryrun" ]; then
  case "$ACTION" in
    pristine) out "would patch (pristine) version=$VER target=$TARGET patch=$PATCH" ;;
    upgrade) out "would upgrade version=$VER target=$TARGET patch=$PATCH" ;;
    rebase)
      if [ -n "$PRISTINE_BACKUP" ]; then
        out "would upgrade (rebase) version=$VER target=$TARGET pristine_backup=$PRISTINE_BACKUP patch=$PATCH"
      else
        out "would fail: version=$VER target=$TARGET reason=no pristine backup (reinstall the plugin, then re-run)"
      fi
      ;;
  esac
  channel_inspect "$VER"
  channel_report "$VER"
  exit "$EX_OK"
fi

# ---- apply ------------------------------------------------------------------
if [ "$ACTION" = "rebase" ] && [ -z "$PRISTINE_BACKUP" ]; then
  err "error: $TARGET carries an older patch and no pristine $VER copy is left in $DIR."
  err "  reinstall @openclaw/feishu $VER (it restores dist/ as pristine), then re-run this installer."
  die_code "$EX_NOBACKUP" "in-place upgrade is impossible; nothing was modified"
fi

# Channel pre-flight BEFORE the lock and before any monitor write: if the
# channel side cannot succeed, the monitor must stay untouched (exit 4).
channel_preflight "$VER"

acquire_lock

TARGET_PRISTINE=""
if row_for_version "$VER"; then TARGET_PRISTINE="$P_PRISTINE"; fi

# Rotate before creating the new backup so a run that keeps failing cannot
# grow the directory without bound.
prune_backups "$DIR" "$TARGET_PRISTINE"

BAK="$(next_backup_path "$DIR" ".monitor.backup-")"
if ! cp -p "$TARGET" "$BAK"; then
  die_code "$EX_PATCH" "could not back up target: $TARGET"
fi
if [ "$(sum "$BAK" 2>/dev/null || true)" != "$CUR" ]; then
  rm -f "$BAK" 2>/dev/null || true
  die_code "$EX_PATCH" "backup verification failed for $BAK; target unchanged"
fi
out "backup: $BAK"

SOURCE="$TARGET"
if [ "$ACTION" = "rebase" ]; then
  SOURCE="$PRISTINE_BACKUP"
  out "restoring pristine $VER from $(basename "$PRISTINE_BACKUP")"
fi
out "applying $ACTION for plugin build $VER"

TMP="$(mktemp "$DIR/.monitor.patch.XXXXXX")" || die_code "$EX_PATCH" "could not create a temp file in $DIR"
register_tmp "$TMP"
if ! cp -p "$SOURCE" "$TMP"; then
  die_code "$EX_PATCH" "could not stage $SOURCE (target unchanged, backup: $BAK)"
fi
if ! run_patch "$TMP" "$PATCH"; then
  die_code "$EX_PATCH" "patch failed; target unchanged (backup: $BAK)"
fi
NEW="$(sum "$TMP" 2>/dev/null || true)"
if [ -z "$NEW" ]; then
  die_code "$EX_PATCH" "could not hash the staged bundle (target unchanged, backup: $BAK)"
fi
if [ "$NEW" != "$EXPECTED_PATCHED" ]; then
  die_code "$EX_PATCH" "post-patch hash mismatch (got $NEW, expected $EXPECTED_PATCHED); target unchanged (backup: $BAK)"
fi
capture_perms "$TARGET"
apply_perms "$TMP"
# Finish staging the second file while the live monitor is still unchanged.
TX_M_TMP="$TMP"; TX_M_BAK="$BAK"; TX_M_SHA="$CUR"; TX_M_WANT="$NEW"
channel_stage "$VER"
commit_transaction "$EX_PATCH" "$EX_CHANNEL"

out "patched OK: $TARGET"
out "sha256: $NEW"
prune_backups "$DIR" "$TARGET_PRISTINE"
if [ -n "$TX_C_TMP" ]; then
  out "channel patched OK: $C_FILE"
  out "channel sha256: $C_PATCHED"
  prune_channel_backups "$(dirname "$C_FILE")" "$C_PRISTINE"
fi

out "Restart the gateway for the change to take effect."
if [ "$RESTART" = "1" ]; then
  if ! restart_gateway; then exit "$EX_RESTART"; fi
fi
exit "$EX_OK"
