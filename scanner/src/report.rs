
use comfy_table::presets::UTF8_FULL;
use comfy_table::{Cell, CellAlignment, Color, ContentArrangement, Table};
use owo_colors::OwoColorize;

use crate::cbom::model::{Cbom, CryptoAsset, Severity};

const MAX_ROWS: usize = 60;

pub fn print_report(cbom: &Cbom) {
    print_banner();
    print_meta(cbom);
    print_summary(cbom);
    print_assets(&cbom.assets);
    print_footer(cbom);
}

fn print_banner() {
    println!();
    println!(
        "  {}  {}",
        "TESSERA".bright_cyan().bold(),
        "Cryptographic Posture Management".bright_black()
    );
    println!(
        "  {}",
        "Discover · Score · Migrate before Q-Day".bright_black()
    );
    println!();
}

fn print_meta(cbom: &Cbom) {
    println!(
        "  {:<12}{}",
        "Target".bright_black(),
        cbom.metadata.target.bright_white().bold()
    );
    println!(
        "  {:<12}{} v{}",
        "Scanner".bright_black(),
        cbom.metadata.tool.name,
        cbom.metadata.tool.version
    );
    println!(
        "  {:<12}{}",
        "Scanned".bright_black(),
        cbom.metadata.generated_at
    );
    println!();
}

fn print_summary(cbom: &Cbom) {
    let s = match &cbom.summary {
        Some(s) => s,
        None => return,
    };

    println!("  {}", "── SUMMARY ──────────────────────────────".bright_black());

    println!(
        "  {:<22}{}",
        "Total assets",
        s.total_assets.to_string().bold()
    );

    let vuln = if s.quantum_vulnerable > 0 {
        s.quantum_vulnerable.to_string().bright_red().bold().to_string()
    } else {
        s.quantum_vulnerable.to_string().green().to_string()
    };
    println!("  {:<22}{}", "Quantum-vulnerable", vuln);

    let score = s.compliance_score;
    let filled = ((score / 10.0).round() as usize).min(10);
    let bar: String = "█".repeat(filled) + &"░".repeat(10 - filled);
    let gauge = format!("{bar}  {score:.1}%");
    let colored = if score >= 80.0 {
        gauge.green().to_string()
    } else if score >= 50.0 {
        gauge.yellow().to_string()
    } else {
        gauge.bright_red().to_string()
    };
    println!("  {:<22}{}", "Quantum-safe score", colored);

    let sev_line = severity_line(&s.by_severity);
    println!("  {:<22}{}", "Severity", sev_line);
    println!();
}

fn severity_line(by_sev: &std::collections::BTreeMap<String, usize>) -> String {
    let order = ["critical", "high", "medium", "low", "info"];
    let mut parts = Vec::new();
    for key in order {
        if let Some(n) = by_sev.get(key) {
            if *n == 0 {
                continue;
            }
            let label = format!("{n} {key}");
            let colored = match key {
                "critical" => label.bright_red().bold().to_string(),
                "high" => label.red().to_string(),
                "medium" => label.yellow().to_string(),
                "low" => label.blue().to_string(),
                _ => label.bright_black().to_string(),
            };
            parts.push(colored);
        }
    }
    if parts.is_empty() {
        "none".bright_black().to_string()
    } else {
        parts.join("   ")
    }
}

fn print_assets(assets: &[CryptoAsset]) {
    if assets.is_empty() {
        println!("  {}", "No cryptographic assets discovered.".bright_black());
        println!();
        return;
    }

    let mut sorted: Vec<&CryptoAsset> = assets.iter().collect();
    sorted.sort_by(|a, b| {
        a.severity
            .rank()
            .cmp(&b.severity.rank())
            .then(a.name.cmp(&b.name))
    });

    let mut table = Table::new();
    table
        .load_preset(UTF8_FULL)
        .set_content_arrangement(ContentArrangement::Dynamic)
        .set_header(vec![
            Cell::new("Severity"),
            Cell::new("Asset"),
            Cell::new("Primitive"),
            Cell::new("Quantum threat"),
            Cell::new("Source"),
            Cell::new("Location"),
        ]);

    for a in sorted.iter().take(MAX_ROWS) {
        table.add_row(vec![
            severity_cell(a.severity),
            Cell::new(&a.name),
            Cell::new(format!("{:?}", a.primitive)),
            Cell::new(a.quantum_threat.label()),
            Cell::new(format!("{:?}", a.source)),
            Cell::new(truncate(&location_of(a), 48)),
        ]);
    }

    println!("{table}");
    if sorted.len() > MAX_ROWS {
        println!(
            "  {}",
            format!("… and {} more assets (see CBOM output)", sorted.len() - MAX_ROWS)
                .bright_black()
        );
    }
    println!();
}

fn location_of(a: &CryptoAsset) -> String {
    match a.evidence.line {
        Some(line) => format!("{}:{}", a.evidence.location, line),
        None => a.evidence.location.clone(),
    }
}

fn severity_cell(sev: Severity) -> Cell {
    let color = match sev {
        Severity::Critical => Color::Red,
        Severity::High => Color::DarkRed,
        Severity::Medium => Color::Yellow,
        Severity::Low => Color::Blue,
        Severity::Info => Color::DarkGrey,
    };
    Cell::new(sev.label())
        .fg(color)
        .set_alignment(CellAlignment::Center)
}

fn print_footer(cbom: &Cbom) {
    let critical = cbom
        .assets
        .iter()
        .filter(|a| a.severity == Severity::Critical)
        .count();
    if critical > 0 {
        println!(
            "  {} {}",
            "▲".bright_red().bold(),
            format!(
                "{critical} critical asset(s) must be migrated to post-quantum cryptography."
            )
            .bright_white()
        );
        let mut seen = std::collections::HashSet::new();
        for a in &cbom.assets {
            if a.severity == Severity::Critical {
                if let Some(rec) = &a.recommendation {
                    if seen.insert(rec.clone()) {
                        println!("    {} {}", "→".bright_cyan(), rec.bright_black());
                    }
                }
            }
        }
    } else {
        println!(
            "  {} {}",
            "✓".green().bold(),
            "No critical quantum-vulnerable assets found.".bright_white()
        );
    }
    println!();
}

fn truncate(s: &str, max: usize) -> String {
    if s.chars().count() <= max {
        s.to_string()
    } else {
        let head: String = s.chars().rev().take(max - 1).collect::<String>();
        let head: String = head.chars().rev().collect();
        format!("…{head}")
    }
}
