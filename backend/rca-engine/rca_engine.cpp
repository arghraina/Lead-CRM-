#include <iostream>
#include <vector>
#include <string>
#include <map>
#include <queue>
#include <algorithm>
#include <cctype>
#include <set>
using namespace std;

struct FailedSpan {
    string serviceName;
    int statusCode;
    string errorMessage;
};

string escapeJson(string s) {
    string res = "";

    for(char ch : s) {
        if(ch == '"') res += "\\\"";
        else if(ch == '\\') res += "\\\\";
        else if(ch == '\n') res += "\\n";
        else res += ch;
    }

    return res;
}

string upperString(string s) {
    for(char &ch : s) {
        ch = toupper(ch);
    }

    return s;
}

bool containsWord(string s, vector<string> words) {
    string t = upperString(s);

    for(string w : words) {
        w = upperString(w);

        if(t.find(w) != string::npos) {
            return true;
        }
    }

    return false;
}

vector<string> splitByPipe(string line) {
    vector<string> parts;
    string cur = "";

    for(char ch : line) {
        if(ch == '|') {
            parts.push_back(cur);
            cur = "";
        } else {
            cur += ch;
        }
    }

    parts.push_back(cur);
    return parts;
}

vector<string> getAffectedServices(
    string rootService,
    map<string, vector<string>> &reverseGraph
) {
    vector<string> affectedServices;
    queue<string> q;
    set<string> vis;

    q.push(rootService);
    vis.insert(rootService);

    while(!q.empty()) {
        string node = q.front();
        q.pop();

        for(string parent : reverseGraph[node]) {
            if(!vis.count(parent)) {
                vis.insert(parent);
                affectedServices.push_back(parent);
                q.push(parent);
            }
        }
    }

    return affectedServices;
}

bool hasFailedDownstream(
    string serviceName,
    map<string, vector<string>> &graph,
    set<string> &failedServices
) {
    queue<string> q;
    set<string> vis;

    q.push(serviceName);
    vis.insert(serviceName);

    while(!q.empty()) {
        string node = q.front();
        q.pop();

        for(string child : graph[node]) {
            if(!vis.count(child)) {
                if(failedServices.count(child)) {
                    return true;
                }

                vis.insert(child);
                q.push(child);
            }
        }
    }

    return false;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int failedCount;
    cin >> failedCount;

    string dummy;
    getline(cin, dummy);

    vector<FailedSpan> failedSpans;
    map<string, FailedSpan> serviceFailureInfo;
    set<string> failedServices;

    for(int i = 0; i < failedCount; i++) {
        string line;
        getline(cin, line);

        vector<string> parts = splitByPipe(line);

        FailedSpan span;
        span.serviceName = parts.size() > 0 ? parts[0] : "unknown-service";
        span.statusCode = parts.size() > 1 ? stoi(parts[1]) : 0;
        span.errorMessage = parts.size() > 2 ? parts[2] : "";

        failedSpans.push_back(span);
        failedServices.insert(span.serviceName);

        if(!serviceFailureInfo.count(span.serviceName)) {
            serviceFailureInfo[span.serviceName] = span;
        } else {
            if(span.statusCode > serviceFailureInfo[span.serviceName].statusCode) {
                serviceFailureInfo[span.serviceName].statusCode = span.statusCode;
            }

            if(span.errorMessage.size()) {
                serviceFailureInfo[span.serviceName].errorMessage += " " + span.errorMessage;
            }
        }
    }

    int n;
    cin >> n;

    map<string, vector<string>> graph;
    map<string, vector<string>> reverseGraph;
    set<string> services;

    for(int i = 0; i < n; i++) {
        string fromService, toService;
        cin >> fromService >> toService;

        graph[fromService].push_back(toService);
        reverseGraph[toService].push_back(fromService);

        services.insert(fromService);
        services.insert(toService);
    }

    int m;
    cin >> m;
    getline(cin, dummy);

    vector<pair<string, string>> logs;

    for(int i = 0; i < m; i++) {
        string line;
        getline(cin, line);

        size_t pos = line.find('|');

        if(pos == string::npos) {
            logs.push_back({"unknown-service", line});
        } else {
            string serviceName = line.substr(0, pos);
            string message = line.substr(pos + 1);

            logs.push_back({serviceName, message});
        }
    }

    string rootService = "";
    int bestScore = -1;
    map<string, int> candidateScores;

    for(auto it : serviceFailureInfo) {
        string serviceName = it.first;
        FailedSpan span = it.second;

        bool hasRootErrorLog = false;
        bool hasSpecificLog = false;

        for(auto log : logs) {
            if(log.first == serviceName) {
                hasRootErrorLog = true;

                if(containsWord(log.second, {
                    "SECRET",
                    "MISSING",
                    "CONFIG",
                    "TIMEOUT",
                    "CONNECTION",
                    "DATABASE",
                    "PAYMENT",
                    "FAILED"
                })) {
                    hasSpecificLog = true;
                }
            }
        }

        bool specificError = containsWord(span.errorMessage, {
            "SECRET",
            "MISSING",
            "CONFIG",
            "TIMEOUT",
            "CONNECTION",
            "DATABASE",
            "PAYMENT",
            "FAILED"
        });

        vector<string> affectedServices = getAffectedServices(serviceName, reverseGraph);

        bool downstreamFailed = hasFailedDownstream(serviceName, graph, failedServices);

        int score = 20;

        if(span.statusCode >= 500) score += 20;
        if(hasRootErrorLog) score += 15;
        if(specificError) score += 20;
        if(hasSpecificLog) score += 10;
        if(!affectedServices.empty()) score += 10;

        if(downstreamFailed) {
            score -= 20;
        } else {
            score += 20;
        }

        score = max(score, 30);
        score = min(score, 95);

        candidateScores[serviceName] = score;

        if(score > bestScore) {
            bestScore = score;
            rootService = serviceName;
        } else if(score == bestScore) {
            bool currentHasDownstream = hasFailedDownstream(serviceName, graph, failedServices);
            bool bestHasDownstream = hasFailedDownstream(rootService, graph, failedServices);

            if(!currentHasDownstream && bestHasDownstream) {
                rootService = serviceName;
            }
        }
    }

    if(rootService == "" && failedSpans.size()) {
        rootService = failedSpans[0].serviceName;
        bestScore = 45;
    }

    FailedSpan rootSpan = serviceFailureInfo[rootService];

    bool hasRootErrorLog = false;
    bool hasSpecificLog = false;

    for(auto log : logs) {
        if(log.first == rootService) {
            hasRootErrorLog = true;

            if(containsWord(log.second, {
                "SECRET",
                "MISSING",
                "CONFIG",
                "TIMEOUT",
                "CONNECTION",
                "DATABASE",
                "PAYMENT",
                "FAILED"
            })) {
                hasSpecificLog = true;
            }
        }
    }

    bool specificError = containsWord(rootSpan.errorMessage, {
        "SECRET",
        "MISSING",
        "CONFIG",
        "TIMEOUT",
        "CONNECTION",
        "DATABASE",
        "PAYMENT",
        "FAILED"
    });

    bool downstreamFailed = hasFailedDownstream(rootService, graph, failedServices);

    vector<string> affectedServices = getAffectedServices(rootService, reverseGraph);

    vector<string> evidence;

    evidence.push_back("RCA compared all failed services in the trace and selected " + rootService + " as the highest scoring root cause candidate.");

    if(rootSpan.statusCode >= 500) {
        evidence.push_back("The suspected root service returned a 5xx server error.");
    }

    if(hasRootErrorLog) {
        evidence.push_back("Error logs exist for the suspected root service.");
    }

    if(!downstreamFailed) {
        evidence.push_back(rootService + " has no failed downstream dependency, so it is likely the origin instead of only a wrapper failure.");
    }

    if(!affectedServices.empty()) {
        evidence.push_back("Reverse dependency BFS found upstream services affected by this failure.");
    }

    if(specificError || hasSpecificLog) {
        evidence.push_back("The error message contains a specific failure signal.");
    }

    string suggestedFix = "Check logs, configuration, recent changes, and downstream calls for " + rootService + ".";

    if(containsWord(rootSpan.errorMessage, {"SECRET", "CONFIG", "MISSING"})) {
        suggestedFix = "Verify environment variables, secrets, and configuration for " + rootService + ".";
    } else if(containsWord(rootSpan.errorMessage, {"TIMEOUT", "SLOW"})) {
        suggestedFix = "Check latency, network calls, timeout limits, and database queries in " + rootService + ".";
    } else if(rootService.find("payment") != string::npos) {
        suggestedFix = "Check payment credentials, payment provider connectivity, and payment-service error logs.";
    } else if(rootService.find("inventory") != string::npos) {
        suggestedFix = "Check stock reservation logic, inventory database queries, and inventory-service logs.";
    } else if(rootService.find("auth") != string::npos) {
        suggestedFix = "Check token validation, auth configuration, and auth-service logs.";
    }

    cout << "{";

    cout << "\"rootService\":\"" << escapeJson(rootService) << "\",";
    cout << "\"confidenceScore\":" << bestScore << ",";

    cout << "\"affectedServices\":[";
    for(int i = 0; i < (int)affectedServices.size(); i++) {
        if(i) cout << ",";
        cout << "\"" << escapeJson(affectedServices[i]) << "\"";
    }
    cout << "],";

    cout << "\"evidence\":[";
    for(int i = 0; i < (int)evidence.size(); i++) {
        if(i) cout << ",";
        cout << "\"" << escapeJson(evidence[i]) << "\"";
    }
    cout << "],";

    cout << "\"suggestedFix\":\"" << escapeJson(suggestedFix) << "\"";

    cout << "}";

    return 0;
}