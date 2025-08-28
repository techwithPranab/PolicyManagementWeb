package com.policymanagement.automation.pages;

import com.policymanagement.automation.base.BaseTest;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.openqa.selenium.By;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.FindBy;
import org.openqa.selenium.support.PageFactory;
import org.openqa.selenium.support.ui.ExpectedConditions;

/**
 * Page Object Model for Login Page
 */
public class LoginPage {
    private static final Logger logger = LogManager.getLogger(LoginPage.class);
    
    // Page elements using Page Factory
    @FindBy(id = "email")
    private WebElement emailField;
    
    @FindBy(id = "password")
    private WebElement passwordField;
    
    @FindBy(xpath = "//button[@type='submit']")
    private WebElement loginButton;
    
    @FindBy(xpath = "//a[contains(text(), 'Sign up here')]")
    private WebElement signUpLink;
    
    @FindBy(xpath = "//div[contains(@class, 'MuiAlert-message')]")
    private WebElement errorMessage;
    
    @FindBy(xpath = "//button[@aria-label='toggle password visibility']")
    private WebElement passwordVisibilityToggle;
    
    @FindBy(xpath = "//h1[contains(text(), 'Policy Management')]")
    private WebElement pageTitle;
    
    public LoginPage() {
        PageFactory.initElements(BaseTest.getDriver(), this);
    }
    
    /**
     * Check if login page is loaded
     */
    public boolean isPageLoaded() {
        try {
            BaseTest.getWait().until(ExpectedConditions.visibilityOf(pageTitle));
            logger.info("Login page loaded successfully");
            return true;
        } catch (Exception e) {
            logger.error("Login page failed to load: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Enter email address
     */
    public LoginPage enterEmail(String email) {
        try {
            BaseTest.getWait().until(ExpectedConditions.elementToBeClickable(emailField));
            emailField.clear();
            emailField.sendKeys(email);
            logger.info("Entered email: {}", email);
        } catch (Exception e) {
            logger.error("Failed to enter email: {}", e.getMessage());
            throw new RuntimeException("Failed to enter email", e);
        }
        return this;
    }
    
    /**
     * Enter password
     */
    public LoginPage enterPassword(String password) {
        try {
            BaseTest.getWait().until(ExpectedConditions.elementToBeClickable(passwordField));
            passwordField.clear();
            passwordField.sendKeys(password);
            logger.info("Entered password");
        } catch (Exception e) {
            logger.error("Failed to enter password: {}", e.getMessage());
            throw new RuntimeException("Failed to enter password", e);
        }
        return this;
    }
    
    /**
     * Click login button
     */
    public void clickLoginButton() {
        try {
            BaseTest.getWait().until(ExpectedConditions.elementToBeClickable(loginButton));
            loginButton.click();
            logger.info("Clicked login button");
            
            // Wait for either dashboard to load or error message to appear
            BaseTest.getWait().until(ExpectedConditions.or(
                ExpectedConditions.urlContains("/dashboard"),
                ExpectedConditions.visibilityOf(errorMessage)
            ));
            
        } catch (Exception e) {
            logger.error("Failed to click login button: {}", e.getMessage());
            throw new RuntimeException("Failed to click login button", e);
        }
    }
    
    /**
     * Perform complete login action
     */
    public DashboardPage login(String email, String password) {
        logger.info("Attempting to login with email: {}", email);
        
        enterEmail(email);
        enterPassword(password);
        clickLoginButton();
        
        // Check if login was successful
        if (isLoginSuccessful()) {
            logger.info("Login successful");
            return new DashboardPage();
        } else {
            String error = getErrorMessage();
            logger.error("Login failed with error: {}", error);
            throw new RuntimeException("Login failed: " + error);
        }
    }
    
    /**
     * Check if login was successful
     */
    public boolean isLoginSuccessful() {
        try {
            return BaseTest.getDriver().getCurrentUrl().contains("/dashboard");
        } catch (Exception e) {
            logger.error("Failed to check login status: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Get error message if login failed
     */
    public String getErrorMessage() {
        try {
            if (isErrorMessageDisplayed()) {
                String error = errorMessage.getText();
                logger.info("Error message found: {}", error);
                return error;
            }
        } catch (Exception e) {
            logger.error("Failed to get error message: {}", e.getMessage());
        }
        return "";
    }
    
    /**
     * Check if error message is displayed
     */
    public boolean isErrorMessageDisplayed() {
        try {
            return errorMessage.isDisplayed();
        } catch (Exception e) {
            return false;
        }
    }
    
    /**
     * Toggle password visibility
     */
    public LoginPage togglePasswordVisibility() {
        try {
            BaseTest.getWait().until(ExpectedConditions.elementToBeClickable(passwordVisibilityToggle));
            passwordVisibilityToggle.click();
            logger.info("Toggled password visibility");
        } catch (Exception e) {
            logger.error("Failed to toggle password visibility: {}", e.getMessage());
        }
        return this;
    }
    
    /**
     * Click sign up link
     */
    public RegisterPage clickSignUpLink() {
        try {
            BaseTest.getWait().until(ExpectedConditions.elementToBeClickable(signUpLink));
            signUpLink.click();
            logger.info("Clicked sign up link");
            return new RegisterPage();
        } catch (Exception e) {
            logger.error("Failed to click sign up link: {}", e.getMessage());
            throw new RuntimeException("Failed to click sign up link", e);
        }
    }
    
    /**
     * Get current page title
     */
    public String getPageTitle() {
        try {
            return BaseTest.getDriver().getTitle();
        } catch (Exception e) {
            logger.error("Failed to get page title: {}", e.getMessage());
            return "";
        }
    }
    
    /**
     * Check if email field is enabled
     */
    public boolean isEmailFieldEnabled() {
        try {
            return emailField.isEnabled();
        } catch (Exception e) {
            return false;
        }
    }
    
    /**
     * Check if password field is enabled
     */
    public boolean isPasswordFieldEnabled() {
        try {
            return passwordField.isEnabled();
        } catch (Exception e) {
            return false;
        }
    }
    
    /**
     * Check if login button is enabled
     */
    public boolean isLoginButtonEnabled() {
        try {
            return loginButton.isEnabled();
        } catch (Exception e) {
            return false;
        }
    }
    
    /**
     * Get email field validation message
     */
    public String getEmailValidationMessage() {
        try {
            // Find helper text for email field
            WebElement helperText = BaseTest.getDriver().findElement(
                By.xpath("//input[@id='email']/following-sibling::*[contains(@class, 'MuiFormHelperText')]")
            );
            return helperText.getText();
        } catch (Exception e) {
            return "";
        }
    }
    
    /**
     * Get password field validation message
     */
    public String getPasswordValidationMessage() {
        try {
            // Find helper text for password field
            WebElement helperText = BaseTest.getDriver().findElement(
                By.xpath("//input[@id='password']/following-sibling::*[contains(@class, 'MuiFormHelperText')]")
            );
            return helperText.getText();
        } catch (Exception e) {
            return "";
        }
    }
}
