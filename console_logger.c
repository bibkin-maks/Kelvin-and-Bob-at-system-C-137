/* console_logger.c  -- mirror a console session into text.txt in real time.
 *
 * Runs a command (default: bash) under a pseudo-terminal so it behaves like a
 * real console, echoes its output to this terminal, and appends every byte to
 * text.txt as it is produced. Local writes are microsecond-scale; see
 * push_loop.sh for syncing text.txt to GitHub on an interval.
 *
 * Build: cc -O2 -o console_logger console_logger.c
 * Use:   ./console_logger                 # log an interactive bash
 *        ./console_logger -- cmd args...   # log that command's output
 */
#define _XOPEN_SOURCE 600
#include <errno.h>
#include <fcntl.h>
#include <pty.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/select.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

static const char *LOG_PATH = "text.txt";

static void stamp(int fd, const char *what) {
    char line[128];
    time_t t = time(NULL);
    struct tm tm;
    localtime_r(&t, &tm);
    char ts[32];
    strftime(ts, sizeof ts, "%Y-%m-%d %H:%M:%S", &tm);
    int n = snprintf(line, sizeof line, "\n===== %s %s =====\n", what, ts);
    write(fd, line, n);
}

int main(int argc, char **argv) {
    char *def[] = {"bash", NULL};
    char **cmd = def;
    if (argc > 1) {
        int i = (strcmp(argv[1], "--") == 0) ? 2 : 1;
        if (argv[i]) cmd = &argv[i];
    }

    int logfd = open(LOG_PATH, O_WRONLY | O_CREAT | O_APPEND, 0644);
    if (logfd < 0) { perror("open text.txt"); return 1; }
    stamp(logfd, "session start");

    int master;
    pid_t pid = forkpty(&master, NULL, NULL, NULL);
    if (pid < 0) { perror("forkpty"); return 1; }
    if (pid == 0) {                 /* child: become the console program */
        execvp(cmd[0], cmd);
        perror("execvp");
        _exit(127);
    }

    char buf[8192];
    for (;;) {
        fd_set r;
        FD_ZERO(&r);
        FD_SET(master, &r);
        FD_SET(STDIN_FILENO, &r);
        int hi = master > STDIN_FILENO ? master : STDIN_FILENO;
        if (select(hi + 1, &r, NULL, NULL, NULL) < 0) {
            if (errno == EINTR) continue;
            break;
        }
        if (FD_ISSET(master, &r)) {          /* program -> screen + log */
            ssize_t k = read(master, buf, sizeof buf);
            if (k <= 0) break;
            write(STDOUT_FILENO, buf, k);
            write(logfd, buf, k);
        }
        if (FD_ISSET(STDIN_FILENO, &r)) {    /* keyboard -> program */
            ssize_t k = read(STDIN_FILENO, buf, sizeof buf);
            if (k <= 0) continue;
            write(master, buf, k);
        }
    }

    stamp(logfd, "session end");
    close(logfd);
    int st;
    waitpid(pid, &st, 0);
    return 0;
}
