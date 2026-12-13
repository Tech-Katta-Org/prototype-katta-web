"""Tests for ci_plan.py, on throwaway git repos.  Run: python3 -m unittest tools/video-hosting/ci_plan_test.py"""
import os, subprocess, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ci_plan


class Repo:
    """A scratch repo with an origin/main ref, so merge-base works the way it does in the plan job."""

    def __init__(self, tmp):
        self.dir = tmp
        self.g("init", "-q", "-b", "main")
        self.g("config", "user.email", "t@example.com")
        self.g("config", "user.name", "t")
        self.g("config", "commit.gpgsign", "false")

    def g(self, *a):
        return subprocess.run(["git", "-C", self.dir, *a], check=True, capture_output=True, text=True).stdout.strip()

    def write(self, path, text="x"):
        full = os.path.join(self.dir, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w") as f:
            f.write(text)

    def lesson(self, name, text="x"):
        self.write(f"tools/video/{name}/scenes.json", text)
        self.write(f"tools/video/{name}/render/render.js", text)

    def commit(self, msg="c"):
        self.g("add", "-A")
        self.g("commit", "-q", "--allow-empty", "-m", msg)
        return self.g("rev-parse", "HEAD")

    def mark_main(self):
        # stands in for the clone's origin/main
        self.g("update-ref", "refs/remotes/origin/main", "HEAD")

    def plan(self, before, label="video/x"):
        sha = self.g("rev-parse", "HEAD")
        inc, notes = ci_plan.plan_push(self.dir, sha, before, "origin/main", label)
        return [e["name"] for e in inc], inc, notes, sha


class PushTests(unittest.TestCase):
    def setUp(self):
        self._t = tempfile.TemporaryDirectory()
        self.addCleanup(self._t.cleanup)
        self.r = Repo(self._t.name)
        self.r.lesson("old")
        self.r.write("tools/video/shared.py")
        self.r.commit("main")
        self.r.mark_main()
        self.r.g("checkout", "-q", "-b", "video/x")

    def test_new_branch(self):
        self.r.lesson("redis")
        self.r.commit()
        names, inc, _, sha = self.r.plan(ci_plan.ZEROS, "video/redis")
        self.assertEqual(names, ["redis"])
        # the pushed commit, not the branch, is what gets rendered; the branch only labels the draft
        self.assertEqual((inc[0]["ref"], inc[0]["label"], inc[0]["kind"]), (sha, "video/redis", "video"))

    def test_second_push_changes_another_lesson(self):
        self.r.lesson("redis")
        first = self.r.commit()
        self.r.lesson("api")
        self.r.commit()
        self.assertEqual(self.r.plan(first)[0], ["api"])

    def test_merge_of_main_that_brought_other_lessons(self):
        self.r.lesson("mine")
        before = self.r.commit()
        self.r.g("checkout", "-q", "main")
        self.r.lesson("theirs")
        self.r.commit("main moves")
        self.r.mark_main()
        self.r.g("checkout", "-q", "video/x")
        self.r.g("merge", "-q", "--no-edit", "main")
        names, _, notes, _ = self.r.plan(before)
        self.assertEqual(names, [])
        self.assertTrue(any("theirs" in n for n in notes))

    def test_md_only_change(self):
        before = self.r.commit()
        self.r.write("tools/video/plan/STRUCTURE.md")
        self.r.commit()
        names, _, notes, _ = self.r.plan(before)
        self.assertEqual(names, [])
        self.assertTrue(any("plan" in n and ".md" in n for n in notes))

    def test_md_alongside_other_files_still_renders(self):
        before = self.r.commit()
        self.r.lesson("redis")
        self.r.write("tools/video/redis/STRUCTURE.md")
        self.r.commit()
        self.assertEqual(self.r.plan(before)[0], ["redis"])

    def test_shared_file_only_change(self):
        before = self.r.commit()
        self.r.write("tools/video/shared.py", "changed")
        self.r.commit()
        self.assertEqual(self.r.plan(before)[0], [])

    def test_deleted_lesson(self):
        # "old" is on main, so the branch's diff against main shows it deleted
        before = self.r.commit()
        self.r.g("rm", "-rq", "tools/video/old")
        self.r.commit()
        names, _, notes, _ = self.r.plan(before)
        self.assertEqual(names, [])
        self.assertTrue(any("old" in n and "deleted" in n for n in notes))

    def test_missing_scenes_json(self):
        self.r.write("tools/video/half/render/render.js")
        before = self.r.commit()
        self.r.write("tools/video/half/render/render.js", "more")
        self.r.commit()
        names, _, notes, _ = self.r.plan(before)
        self.assertEqual(names, [])
        self.assertTrue(any("half" in n for n in notes))

    def test_missing_before_uses_branch_changes_alone(self):
        self.r.lesson("a")
        self.r.commit()
        self.r.lesson("b")
        self.r.commit()
        # a force push: the old commit is gone from the clone
        self.assertEqual(self.r.plan("1" * 40)[0], ["a", "b"])
        self.assertEqual(self.r.plan("")[0], ["a", "b"])

    def test_bad_folder_name_is_skipped_with_a_message(self):
        self.r.lesson("Bad_Name")
        self.r.commit()
        names, _, notes, _ = self.r.plan(ci_plan.ZEROS)
        self.assertEqual(names, [])
        self.assertTrue(any("Bad_Name" in n for n in notes))

    def test_reel_kind_on_push(self):
        self.r.lesson("redis-reel")
        self.r.commit()
        self.assertEqual(self.r.plan(ci_plan.ZEROS)[1][0]["kind"], "reel")


class ManualTests(unittest.TestCase):
    def test_valid(self):
        inc, _ = ci_plan.plan_manual("redis, api-design", "main")
        self.assertEqual([(e["name"], e["ref"], e["label"]) for e in inc], [("redis", "main", "main"), ("api-design", "main", "main")])

    def test_duplicates_are_dropped(self):
        inc, _ = ci_plan.plan_manual("redis redis", "main")
        self.assertEqual(len(inc), 1)

    def test_bad_name(self):
        with self.assertRaises(SystemExit) as c:
            ci_plan.plan_manual("redis Bad;name", "main")
        self.assertIn("bad lesson names: ['Bad;name']", str(c.exception))

    def test_empty(self):
        for text in ("", "  ,  "):
            with self.assertRaises(SystemExit) as c:
                ci_plan.plan_manual(text, "main")
            self.assertIn("none given", str(c.exception))

    def test_reel_kind(self):
        inc, _ = ci_plan.plan_manual("redis redis-reel", "main")
        self.assertEqual([e["kind"] for e in inc], ["video", "reel"])


if __name__ == "__main__":
    unittest.main()
