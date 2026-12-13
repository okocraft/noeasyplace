plugins {
    alias(libs.plugins.paperPlugin)
}

group = "net.okocraft"
version = "1.0.0"

repositories {
    mavenCentral()
}

paperPlugin {
    paper(libs.paper.api)
    jarName = "noeasyplace-${project.version}"
}

dependencies {
    implementation(libs.mcmsgdef)
}
