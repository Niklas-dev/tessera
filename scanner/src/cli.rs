
use std::path::PathBuf;
use std::time::Duration;

use clap::{Args, Parser, Subcommand, ValueEnum};
use dialoguer::{theme::ColorfulTheme, Confirm, Input, Select};
use indicatif::{ProgressBar, ProgressStyle};
use owo_colors::OwoColorize;

use tessera::cbom::cyclonedx::to_cyclonedx;
use tessera::cbom::model::{Cbom, CryptoAsset};
use tessera::report::print_report;
use tessera::scanners::{certs, deps, source, tls};

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

#[derive(Parser)]
#[command(
    name = "tessera",
    version,
    about = "Tessera — Cryptographic Posture Management. Discover crypto, score quantum risk, emit a CBOM.",
    long_about = None,
)]
pub struct Cli {
    #[command(subcommand)]
    pub command: Option<Command>,
}

#[derive(Subcommand)]
pub enum Command {
    Scan {
        #[command(subcommand)]
        target: ScanTarget,
    },
    Interactive,
    Gate {
        path: PathBuf,
        #[arg(long, default_value_t = 0)]
        max_critical: usize,
        #[arg(long, default_value_t = usize::MAX)]
        max_high: usize,
        #[arg(long = "endpoint", value_name = "HOST:PORT")]
        endpoints: Vec<String>,
    },
}

#[derive(Subcommand)]
pub enum ScanTarget {
    Code {
        path: PathBuf,
        #[command(flatten)]
        out: OutputOpts,
    },
    Deps {
        path: PathBuf,
        #[command(flatten)]
        out: OutputOpts,
    },
    Certs {
        path: PathBuf,
        #[command(flatten)]
        out: OutputOpts,
    },
    Tls {
        endpoint: String,
        #[command(flatten)]
        out: OutputOpts,
    },
    All {
        path: PathBuf,
        #[arg(long = "endpoint", value_name = "HOST:PORT")]
        endpoints: Vec<String>,
        #[command(flatten)]
        out: OutputOpts,
    },
}

#[derive(Args, Clone, Default)]
pub struct OutputOpts {
    #[arg(long, value_name = "FILE")]
    pub out: Option<PathBuf>,
    #[arg(long, value_enum, default_value_t = Format::Tessera)]
    pub format: Format,
    #[arg(long, value_name = "URL")]
    pub push: Option<String>,
    #[arg(long, value_name = "TOKEN")]
    pub token: Option<String>,
    #[arg(long)]
    pub quiet: bool,
}

#[derive(ValueEnum, Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Format {
    #[default]
    Tessera,
    Cyclonedx,
}

pub fn run(cli: Cli) -> Result<()> {
    match cli.command {
        None | Some(Command::Interactive) => interactive(),
        Some(Command::Gate {
            path,
            max_critical,
            max_high,
            endpoints,
        }) => gate(path, max_critical, max_high, endpoints),
        Some(Command::Scan { target }) => {
            let (label, assets, out) = run_target(target)?;
            emit(label, assets, &out)
        }
    }
}

fn run_target(target: ScanTarget) -> Result<(String, Vec<CryptoAsset>, OutputOpts)> {
    Ok(match target {
        ScanTarget::Code { path, out } => {
            let assets = with_spinner("Scanning source code", || source::scan(&path))?;
            (format!("source:{}", path.display()), assets, out)
        }
        ScanTarget::Deps { path, out } => {
            let assets = with_spinner("Scanning dependencies", || deps::scan(&path))?;
            (format!("deps:{}", path.display()), assets, out)
        }
        ScanTarget::Certs { path, out } => {
            let assets = with_spinner("Scanning certificates", || certs::scan(&path))?;
            (format!("certs:{}", path.display()), assets, out)
        }
        ScanTarget::Tls { endpoint, out } => {
            let assets = with_spinner("Handshaking TLS endpoint", || tls::scan(&endpoint))?;
            (format!("tls:{endpoint}"), assets, out)
        }
        ScanTarget::All {
            path,
            endpoints,
            out,
        } => {
            let assets = scan_everything(&path, &endpoints);
            (format!("all:{}", path.display()), assets, out)
        }
    })
}

fn scan_everything(path: &std::path::Path, endpoints: &[String]) -> Vec<CryptoAsset> {
    let mut assets = Vec::new();
    if let Ok(mut a) = with_spinner("Scanning source code", || source::scan(path)) {
        assets.append(&mut a);
    }
    if let Ok(mut a) = with_spinner("Scanning dependencies", || deps::scan(path)) {
        assets.append(&mut a);
    }
    if let Ok(mut a) = with_spinner("Scanning certificates", || certs::scan(path)) {
        assets.append(&mut a);
    }
    for ep in endpoints {
        match with_spinner(&format!("Handshaking {ep}"), || tls::scan(ep)) {
            Ok(mut a) => assets.append(&mut a),
            Err(e) => eprintln!("  {} tls {ep}: {e}", "skipped".yellow()),
        }
    }
    assets
}

fn emit(label: String, assets: Vec<CryptoAsset>, out: &OutputOpts) -> Result<()> {
    let cbom = Cbom::new(label, assets);

    if !out.quiet {
        print_report(&cbom);
    }

    let doc = match out.format {
        Format::Tessera => serde_json::to_value(&cbom)?,
        Format::Cyclonedx => to_cyclonedx(&cbom),
    };
    let json = serde_json::to_string_pretty(&doc)?;

    if let Some(path) = &out.out {
        std::fs::write(path, &json)?;
        if !out.quiet {
            println!("  {} {}", "✓ CBOM written to".green(), path.display());
        }
    }
    if let Some(url) = &out.push {
        push(url, out.token.as_deref(), &doc)?;
        if !out.quiet {
            println!("  {} {url}", "✓ CBOM pushed to".green());
        }
    }
    if out.out.is_none() && out.push.is_none() && out.quiet {
        println!("{json}");
    }
    Ok(())
}

fn gate(path: PathBuf, max_critical: usize, max_high: usize, endpoints: Vec<String>) -> Result<()> {
    let assets = scan_everything(&path, &endpoints);
    let cbom = Cbom::new(format!("gate:{}", path.display()), assets);
    let summary = cbom.summary.clone().unwrap_or_else(|| {
        tessera::cbom::model::Summary::from_assets(&cbom.assets)
    });

    let critical = *summary.by_severity.get("critical").unwrap_or(&0);
    let high = *summary.by_severity.get("high").unwrap_or(&0);

    println!();
    println!("  {}  {}", "TESSERA GATE".bright_cyan().bold(), cbom.metadata.target.bright_black());
    println!(
        "  {} assets · {} quantum-vulnerable · {:.1}% quantum-safe",
        summary.total_assets,
        summary.quantum_vulnerable.to_string().bright_red(),
        summary.compliance_score
    );
    println!(
        "  critical {} (max {})   high {} (max {})",
        sev_count(critical, critical > max_critical),
        fmt_max(max_critical),
        sev_count(high, high > max_high),
        fmt_max(max_high),
    );

    let failed = critical > max_critical || high > max_high;
    if failed {
        println!("  {} quantum-risk gate failed\n", "✗".bright_red().bold());
        std::process::exit(1);
    }
    println!("  {} quantum-risk gate passed\n", "✓".green().bold());
    Ok(())
}

fn sev_count(n: usize, over: bool) -> String {
    if over {
        n.to_string().bright_red().bold().to_string()
    } else {
        n.to_string().green().to_string()
    }
}
fn fmt_max(m: usize) -> String {
    if m == usize::MAX { "∞".to_string() } else { m.to_string() }
}

fn interactive() -> Result<()> {
    banner();
    let theme = ColorfulTheme::default();

    loop {
        let choice = match Select::with_theme(&theme)
            .with_prompt("What would you like to scan?")
            .items(&[
                "Everything (source + deps + certs)",
                "Source code",
                "Dependencies",
                "Certificates",
                "TLS endpoint",
                "Quit",
            ])
            .default(0)
            .interact()
        {
            Ok(i) => i,
            Err(_) => {
                println!(
                    "\n  Interactive mode needs a terminal. Try: {}\n",
                    "tessera scan all .".bright_cyan()
                );
                return Ok(());
            }
        };

        let target: Option<ScanTarget> = match choice {
            5 => None,
            0 => {
                let path = ask_path(&theme, "Directory to scan");
                let endpoints = ask_endpoints(&theme);
                Some(ScanTarget::All { path, endpoints, out: OutputOpts::default() })
            }
            1 => Some(ScanTarget::Code { path: ask_path(&theme, "Source directory"), out: OutputOpts::default() }),
            2 => Some(ScanTarget::Deps { path: ask_path(&theme, "Project directory"), out: OutputOpts::default() }),
            3 => Some(ScanTarget::Certs { path: ask_path(&theme, "Certificate file or directory"), out: OutputOpts::default() }),
            4 => {
                let endpoint: String = Input::with_theme(&theme)
                    .with_prompt("TLS endpoint (host or host:port)")
                    .default("example.com:443".into())
                    .interact_text()
                    .unwrap_or_default();
                Some(ScanTarget::Tls { endpoint, out: OutputOpts::default() })
            }
            _ => None,
        };

        let Some(target) = target else {
            println!("  {}\n", "Goodbye.".bright_black());
            return Ok(());
        };

        let (label, assets, _) = run_target(target)?;
        let cbom = Cbom::new(label, assets);
        print_report(&cbom);

        if Confirm::with_theme(&theme)
            .with_prompt("Save this CBOM to a file?")
            .default(false)
            .interact()
            .unwrap_or(false)
        {
            let file: String = Input::with_theme(&theme)
                .with_prompt("Filename")
                .default("cbom.json".into())
                .interact_text()
                .unwrap_or_else(|_| "cbom.json".into());
            let json = serde_json::to_string_pretty(&cbom)?;
            std::fs::write(&file, json)?;
            println!("  {} {file}\n", "✓ saved".green());
        }

        if !Confirm::with_theme(&theme)
            .with_prompt("Run another scan?")
            .default(true)
            .interact()
            .unwrap_or(false)
        {
            println!("  {}\n", "Done.".bright_black());
            return Ok(());
        }
    }
}

fn ask_path(theme: &ColorfulTheme, prompt: &str) -> PathBuf {
    let p: String = Input::with_theme(theme)
        .with_prompt(prompt)
        .default(".".into())
        .interact_text()
        .unwrap_or_else(|_| ".".into());
    PathBuf::from(p)
}

fn ask_endpoints(theme: &ColorfulTheme) -> Vec<String> {
    if !Confirm::with_theme(theme)
        .with_prompt("Also scan a live TLS endpoint?")
        .default(false)
        .interact()
        .unwrap_or(false)
    {
        return Vec::new();
    }
    let ep: String = Input::with_theme(theme)
        .with_prompt("TLS endpoint (host:port)")
        .default("example.com:443".into())
        .interact_text()
        .unwrap_or_default();
    if ep.is_empty() { Vec::new() } else { vec![ep] }
}

fn banner() {
    println!();
    println!(
        "  {}  {}",
        "TESSERA".bright_cyan().bold(),
        "Cryptographic Posture Management".bright_black()
    );
    println!("  {}\n", "Interactive scanner".bright_black());
}

fn with_spinner<T, F: FnOnce() -> T>(message: &str, f: F) -> T {
    let pb = ProgressBar::new_spinner();
    pb.set_style(
        ProgressStyle::with_template("  {spinner:.cyan} {msg}")
            .unwrap_or_else(|_| ProgressStyle::default_spinner()),
    );
    pb.set_message(message.to_string());
    pb.enable_steady_tick(Duration::from_millis(80));
    let result = f();
    pb.finish_and_clear();
    result
}

fn push(url: &str, token: Option<&str>, doc: &serde_json::Value) -> Result<()> {
    let mut req = ureq::post(url).set("Content-Type", "application/json");
    if let Some(t) = token {
        req = req.set("Authorization", &format!("Bearer {t}"));
    }
    req.send_json(doc)?;
    Ok(())
}
