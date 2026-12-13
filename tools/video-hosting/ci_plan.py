#!/usr/bin/env python3
"""CI (render-videos.yml): decide which lessons the Render videos run renders, and write the job matrix.

By hand (workflow_dispatch): the lessons typed in the form.
On a push to a working branch: the lessons whose files that push changed (see plan_push).
Writes `matrix` and `count` to $GITHUB_OUTPUT and a short summary to $GITHUB_STEP_SUMMARY.
Env: EVENT, LESSONS and REF (by hand); REF_NAME, SHA, BEFORE (push); BASE (default origin/main).
Standard library only, so the plan job needs no setup step beyond the checkout.
"""
import json, os, re, subprocess, sys

NAME = re.compile(r"[a-z0-9-]+")
ZEROS = "0" * 40
ROOT = "tools/video"
# what a lesson folder must hold to be renderable at all; every lesson on main has both
NEEDED = ("scenes.json", "render/render.js")


def git(repo, *args):
    return subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)


def entry(name, ref, label):
    # label is only for people (the draft's origin text), ref is what gets checked out
    return {"name": name, "kind": "reel" if name.endswith("-reel") else "video", "ref": ref, "label": label}


def plan_manual(lessons, ref):
    # same names, same errors as the old inline script, so running by hand behaves as before
    names = lessons.replace(",", " ").split()
    bad = [n for n in names if not NAME.fullmatch(n)]
    if not names or bad:
        raise SystemExit(f"bad lesson names: {bad or 'none given'}")
    return [entry(n, ref, ref) for n in dict.fromkeys(names)], []


def changed_lessons(repo, a, b):
    """{lesson: True if a file other than *.md changed, False if only .md files did} between commits a and b."""
    r = git(repo, "diff", "--name-only", "--no-renames", "-z", a, b, "--", ROOT)
    if r.returncode != 0:
        raise SystemExit(f"git diff {a} {b} failed: {r.stderr.strip()}")
    out = {}
    for path in filter(None, r.stdout.split("\0")):
        parts = path.split("/")
        # files straight in tools/video/ are shared scripts, not a lesson
        if len(parts) < 4:
            continue
        # a plan (STRUCTURE.md) is pushed before there is anything to render
        out[parts[2]] = out.get(parts[2], False) or not path.endswith(".md")
    return out


def has_commit(repo, sha):
    return git(repo, "cat-file", "-e", sha + "^{commit}").returncode == 0


def renderable(repo, sha, name):
    # ls-tree reads only trees, so it works in a blobless clone without fetching file contents
    r = git(repo, "ls-tree", "--name-only", sha, *[f"{ROOT}/{name}/{f}" for f in NEEDED])
    return r.returncode == 0 and len(r.stdout.split("\n")) - 1 == len(NEEDED)


def plan_push(repo, sha, before, base, label):
    notes = []
    mb = git(repo, "merge-base", base, sha)
    if mb.returncode != 0:
        raise SystemExit(f"no common history with {base}: {mb.stderr.strip()}")
    a = changed_lessons(repo, mb.stdout.strip(), sha)
    # a new branch (all zeros) or a force push (old commit gone) has no usable "before"; the branch's own changes stand alone
    if not before or before == ZEROS or not has_commit(repo, before):
        notes.append("no earlier commit to compare with: using everything this branch changed")
        b = None
    else:
        b = changed_lessons(repo, before, sha)
    include = []
    for name in sorted(set(a) | set(b or {})):
        # printed with repr because folder names are untrusted text and logs read ::commands:: at line starts
        shown = repr(name)
        if not NAME.fullmatch(name):
            notes.append(f"skipped {shown}: the name must be lowercase letters, digits and dashes")
        elif name not in a:
            notes.append(f"skipped {name}: not changed on this branch (it came in with main)")
        elif b is not None and name not in b:
            notes.append(f"skipped {name}: not changed in this push")
        elif not a[name] or (b is not None and not b[name]):
            notes.append(f"skipped {name}: only .md files changed")
        elif not renderable(repo, sha, name):
            notes.append(f"skipped {name}: not at this commit with {' and '.join(NEEDED)} (deleted or not ready)")
        else:
            include.append(entry(name, sha, label))
    return include, notes


def main():
    env = os.environ
    if env["EVENT"] == "workflow_dispatch":
        include, notes = plan_manual(env["LESSONS"], env["REF"])
    else:
        include, notes = plan_push(".", env["SHA"], env.get("BEFORE", ""), env.get("BASE", "origin/main"), env["REF_NAME"])
    for n in notes:
        print(n)
    lines = ["### Render videos", ""]
    if include:
        lines += [f"- {e['name']}: https://video.katta.cc/watch/{e['name']}-draft" for e in include]
    else:
        lines.append("Nothing needed rendering.")
    lines += [""] + [f"- {n}" for n in notes]
    # the render job's `if:` reads count, because an empty matrix is an error in Actions
    with open(env.get("GITHUB_OUTPUT", os.devnull), "a") as f:
        f.write("matrix=" + json.dumps({"include": include}) + f"\ncount={len(include)}\n")
    with open(env.get("GITHUB_STEP_SUMMARY", os.devnull), "a") as f:
        f.write("\n".join(lines) + "\n")


if __name__ == "__main__":
    main()
